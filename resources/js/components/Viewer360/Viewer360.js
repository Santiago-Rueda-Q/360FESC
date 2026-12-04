import { ref, onMounted, onBeforeUnmount, watch, reactive } from 'vue';
import * as THREE from 'three';
import { createHotspotSprite, animateHotspots } from './hotspots';
import { setupControls } from './controls';

export default {
    name: 'Viewer360',
    props: {
        imageUrl: String,
        hotspots: Array,
        previewHotspot: Object,
        editMode: { type: Boolean, default: false }
    },
    emits: ['hotspot-click', 'add-hotspot'],
    setup(props, { emit }) {
        const container = ref(null);
        
        let scene, camera, renderer, sphere, geometry, material;
        let animationFrameId = null;
        let resizeObserver = null;
        let maxAnisotropy = 1;
        const hotspotsGroup = new THREE.Group();
        let previewSprite = null;
        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        const textureLoader = new THREE.TextureLoader();

        const shaderUniforms = {
            uTexelSize: { value: new THREE.Vector2(0, 0) },
            uSharpenStrength: { value: 0.32 },
            uHalfBand: { value: Math.PI / 2 },
            uEdgeFeather: { value: 0.0 },
            uTopColor: { value: new THREE.Color(0x141414) },
            uBottomColor: { value: new THREE.Color(0x141414) }
        };

        const viewState = reactive({
            lon: 180, lat: 0,
            halfBandDeg: 90,
            phi: 0, theta: 0,
            onPointerDownMouseX: 0, onPointerDownMouseY: 0,
            onPointerDownLon: 0, onPointerDownLat: 0,
            isUserInteracting: false
        });

        const bridge = {
            state: viewState,
            container,
            camera: null,
            sphere: null,
            hotspotsGroup,
            raycaster,
            mouse,
            props,
            emit
        };

        let controls;

        const getViewportSize = () => {
            const width = container.value?.clientWidth || window.innerWidth;
            const height = container.value?.clientHeight || window.innerHeight;
            return { width, height: Math.max(height, 1) };
        };

        const computeEdgeColors = (img) => {
            try {
                const canvas = document.createElement('canvas');
                const w = 32;
                const h = 16;
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);
                const data = ctx.getImageData(0, 0, w, h).data;

                let tr = 0, tg = 0, tb = 0;
                let br = 0, bg = 0, bb = 0;

                for (let x = 0; x < w; x++) {
                    const topIdx = x * 4;
                    tr += data[topIdx];
                    tg += data[topIdx + 1];
                    tb += data[topIdx + 2];

                    const botIdx = ((h - 1) * w + x) * 4;
                    br += data[botIdx];
                    bg += data[botIdx + 1];
                    bb += data[botIdx + 2];
                }

                const toLinear = (sum) => Math.pow(sum / (255 * w), 2.2);
                return {
                    top: new THREE.Color(toLinear(tr), toLinear(tg), toLinear(tb)),
                    bottom: new THREE.Color(toLinear(br), toLinear(bg), toLinear(bb))
                };
            } catch {
                return {
                    top: new THREE.Color(0x181818),
                    bottom: new THREE.Color(0x181818)
                };
            }
        };

        const applyPanoramaProjection = (img) => {
            if (!img || !img.width || !img.height) return;

            shaderUniforms.uTexelSize.value.set(1.0 / img.width, 1.0 / img.height);
            const aspect = img.width / img.height;

            if (aspect > 2.15) {
                // Panorama cilíndrico (típico de celular): preservar proporción 1:1 sin estirar hacia los polos
                const halfBandRad = THREE.MathUtils.clamp(Math.PI / aspect, 0.42, Math.PI / 2);
                const halfBandDeg = THREE.MathUtils.radToDeg(halfBandRad);

                shaderUniforms.uHalfBand.value = halfBandRad;
                shaderUniforms.uEdgeFeather.value = 0.015;

                const edgeColors = computeEdgeColors(img);
                shaderUniforms.uTopColor.value.copy(edgeColors.top);
                shaderUniforms.uBottomColor.value.copy(edgeColors.bottom);

                viewState.halfBandDeg = halfBandDeg;
            } else {
                // Equirectangular estándar 2:1 (360° x 180°)
                shaderUniforms.uHalfBand.value = Math.PI / 2;
                shaderUniforms.uEdgeFeather.value = 0.0;
                viewState.halfBandDeg = 90;
            }
        };

        const loadPanoramaTexture = (url) => {
            if (!url) return null;

            const texture = textureLoader.load(url, (loadedTex) => {
                applyPanoramaProjection(loadedTex.image);
                loadedTex.needsUpdate = true;
            });

            texture.colorSpace = THREE.SRGBColorSpace;
            texture.anisotropy = maxAnisotropy;
            texture.minFilter = THREE.LinearMipmapLinearFilter;
            texture.magFilter = THREE.LinearFilter;
            texture.generateMipmaps = true;
            texture.wrapS = THREE.RepeatWrapping;
            texture.wrapT = THREE.ClampToEdgeWrapping;

            return texture;
        };

        const createSharpPanoramaMaterial = (texture) => {
            const mat = new THREE.MeshBasicMaterial({ map: texture });
            mat.customProgramCacheKey = () => 'sharp-panorama-v2';

            mat.onBeforeCompile = (shader) => {
                shader.uniforms.uTexelSize = shaderUniforms.uTexelSize;
                shader.uniforms.uSharpenStrength = shaderUniforms.uSharpenStrength;
                shader.uniforms.uHalfBand = shaderUniforms.uHalfBand;
                shader.uniforms.uEdgeFeather = shaderUniforms.uEdgeFeather;
                shader.uniforms.uTopColor = shaderUniforms.uTopColor;
                shader.uniforms.uBottomColor = shaderUniforms.uBottomColor;

                shader.fragmentShader = shader.fragmentShader.replace(
                    '#include <map_pars_fragment>',
                    `#include <map_pars_fragment>
                    uniform vec2 uTexelSize;
                    uniform float uSharpenStrength;
                    uniform float uHalfBand;
                    uniform float uEdgeFeather;
                    uniform vec3 uTopColor;
                    uniform vec3 uBottomColor;

                    vec3 sampleSeamlessPanorama(vec2 uv) {
                        vec3 base = texture2D(map, uv).rgb;
                        if (uTexelSize.x > 0.0) {
                            vec3 n1 = texture2D(map, uv + vec2(uTexelSize.x, 0.0)).rgb;
                            vec3 n2 = texture2D(map, uv - vec2(uTexelSize.x, 0.0)).rgb;
                            vec3 n3 = texture2D(map, vec2(uv.x, clamp(uv.y + uTexelSize.y, 0.002, 0.998))).rgb;
                            vec3 n4 = texture2D(map, vec2(uv.x, clamp(uv.y - uTexelSize.y, 0.002, 0.998))).rgb;
                            vec3 blur = 0.25 * (n1 + n2 + n3 + n4);
                            base = clamp(base + uSharpenStrength * (base - blur), 0.0, 1.0);
                        }
                        if (uEdgeFeather > 0.0) {
                            float d = min(uv.x, 1.0 - uv.x);
                            if (d < uEdgeFeather) {
                                float w = 1.0 - smoothstep(0.0, uEdgeFeather, d);
                                vec3 leftEdge = texture2D(map, vec2(0.004, uv.y)).rgb;
                                vec3 rightEdge = texture2D(map, vec2(0.996, uv.y)).rgb;
                                vec3 seamAvg = 0.5 * (leftEdge + rightEdge);
                                base = mix(base, seamAvg, w * 0.85);
                            }
                        }
                        return base;
                    }`
                );

                shader.fragmentShader = shader.fragmentShader.replace(
                    '#include <map_fragment>',
                    `#ifdef USE_MAP
                        vec4 sampledDiffuseColor = vec4(1.0);
                        float latAngle = (vMapUv.y - 0.5) * 3.14159265;
                        float absLat = abs(latAngle);

                        if (uHalfBand < 1.56) {
                            float rawV = latAngle / (2.0 * uHalfBand) + 0.5;
                            float clampedV = clamp(rawV, 0.005, 0.995);
                            vec3 crisp = sampleSeamlessPanorama(vec2(vMapUv.x, clampedV));

                            // Suavizado progresivo con mipmap hardware + degradado hacia el tono ambiente (sin líneas ni abanicos)
                            float borderDist = absLat - (uHalfBand - 0.04);
                            if (borderDist <= 0.0) {
                                sampledDiffuseColor.rgb = crisp;
                            } else {
                                float t = clamp(borderDist / 0.16, 0.0, 1.0);
                                float mipBias = mix(0.0, 7.0, t);
                                vec3 softMip = texture2D(map, vec2(vMapUv.x, clampedV), mipBias).rgb;
                                vec3 blurred = mix(crisp, softMip, smoothstep(0.0, 0.06, borderDist));

                                vec3 capTone = latAngle > 0.0 ? uTopColor : uBottomColor;
                                float capMix = smoothstep(0.02, 0.16, borderDist);
                                sampledDiffuseColor.rgb = mix(blurred, capTone, capMix);
                            }
                        } else {
                            sampledDiffuseColor.rgb = sampleSeamlessPanorama(vec2(vMapUv.x, clamp(vMapUv.y, 0.001, 0.999)));
                        }

                        diffuseColor *= sampledDiffuseColor;
                    #endif`
                );
            };
            return mat;
        };

        const init = () => {
            const { width, height } = getViewportSize();

            scene = new THREE.Scene();
            scene.add(hotspotsGroup);

            camera = new THREE.PerspectiveCamera(62, width / height, 1, 1500);
            bridge.camera = camera;

            renderer = new THREE.WebGLRenderer({
                antialias: true,
                powerPreference: 'high-performance',
                precision: 'highp'
            });
            renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2));
            renderer.setSize(width, height);
            renderer.outputColorSpace = THREE.SRGBColorSpace;
            renderer.toneMapping = THREE.NoToneMapping;

            maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

            geometry = new THREE.SphereGeometry(500, 128, 96);
            geometry.scale(-1, 1, 1);

            const texture = loadPanoramaTexture(props.imageUrl);
            material = createSharpPanoramaMaterial(texture);

            sphere = new THREE.Mesh(geometry, material);
            bridge.sphere = sphere;
            scene.add(sphere);

            renderHotspots();
            updatePreview();
            
            if (container.value) {
                container.value.appendChild(renderer.domElement);
                controls = setupControls(bridge); 
                container.value.addEventListener('pointerdown', controls.onPointerDown);
                container.value.addEventListener('wheel', controls.onDocumentMouseWheel, { passive: true });

                resizeObserver = new ResizeObserver(onWindowResize);
                resizeObserver.observe(container.value);
            }
            
            window.addEventListener('resize', onWindowResize);
            animate();
        };

        const renderHotspots = () => {
            while(hotspotsGroup.children.length > 0) hotspotsGroup.remove(hotspotsGroup.children[0]);
            props.hotspots?.forEach(h => hotspotsGroup.add(createHotspotSprite(h)));
        };

        const updatePreview = () => {
            if (previewSprite) scene.remove(previewSprite);
            if (props.previewHotspot) {
                previewSprite = createHotspotSprite(props.previewHotspot, true);
                scene.add(previewSprite);
            }
        };

        const onWindowResize = () => {
            if (!camera || !renderer) return;
            const { width, height } = getViewportSize();
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height);
        };

        const animate = () => {
            animationFrameId = requestAnimationFrame(animate);
            update();
        };

        const update = () => {
            const dynamicMaxLat = viewState.halfBandDeg >= 85
                ? 85
                : Math.max(6, viewState.halfBandDeg - camera.fov * 0.34);

            viewState.lat = Math.max(-dynamicMaxLat, Math.min(dynamicMaxLat, viewState.lat));
            viewState.phi = THREE.MathUtils.degToRad(90 - viewState.lat);
            viewState.theta = THREE.MathUtils.degToRad(viewState.lon);

            const x = 500 * Math.sin(viewState.phi) * Math.cos(viewState.theta);
            const y = 500 * Math.cos(viewState.phi);
            const z = 500 * Math.sin(viewState.phi) * Math.sin(viewState.theta);

            camera.lookAt(x, y, z);
            
            const time = Date.now() * 0.003;
            animateHotspots(hotspotsGroup, previewSprite, time);

            renderer.render(scene, camera);
        };

        onMounted(init);

        onBeforeUnmount(() => {
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
            if (resizeObserver) resizeObserver.disconnect();
            if (container.value && controls) {
                container.value.removeEventListener('pointerdown', controls.onPointerDown);
                container.value.removeEventListener('wheel', controls.onDocumentMouseWheel);
            }
            if (sphere?.material?.map) sphere.material.map.dispose();
            if (material) material.dispose();
            if (geometry) geometry.dispose();
            if (renderer) {
                renderer.dispose();
                if (container.value && renderer.domElement.parentNode === container.value) {
                    container.value.removeChild(renderer.domElement);
                }
            }
            window.removeEventListener('resize', onWindowResize);
        });

        watch(() => props.imageUrl, (url) => {
            if (sphere) {
                const oldMap = sphere.material.map;
                shaderUniforms.uTexelSize.value.set(0, 0);
                viewState.lat = 0;
                sphere.material.map = loadPanoramaTexture(url);
                sphere.material.needsUpdate = true;
                if (oldMap) oldMap.dispose();
            }
        });

        watch(() => props.hotspots, renderHotspots, { deep: true, immediate: true });
        watch(() => props.previewHotspot, updatePreview, { deep: true });

        return { container };
    }
};
