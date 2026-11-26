<template>
    <div class="map-picker-container">
        <div class="map-picker-header">
            <span class="instruction">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16" class="header-icon">
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                </svg>
                Haz clic exactamente sobre el plano del campus para ubicar este espacio
            </span>
            <div class="header-controls">
                <span v-if="coords.x !== null && coords.y !== null" class="coord-badge">
                    X: {{ coords.x.toFixed(1) }}% | Y: {{ coords.y.toFixed(1) }}%
                </span>
                <button v-if="coords.x !== null" type="button" @click.stop="clearPoint" class="btn-clear-point">
                    Quitar punto
                </button>
            </div>
        </div>

        <div class="map-viewport" ref="mapContainer" @click="handleMapClick">
            <img 
                ref="mapImgRef"
                :src="mapImage" 
                alt="Plano Campus FESC" 
                class="map-bg" 
                draggable="false" 
            />

            <!-- Puntos de otros espacios en el mapa como referencia sutil -->
            <div 
                v-for="esp in otherEspacios" 
                :key="'other-' + esp.id"
                class="other-pin-wrapper"
                :style="{ left: esp.map_x + '%', top: esp.map_y + '%' }"
                :title="esp.nombre"
            >
                <div class="other-circle"></div>
            </div>

            <!-- Pin actual seleccionado: la punta inferior del pin coincide milimetricamente con el clic -->
            <div 
                v-if="coords.x !== null && coords.y !== null" 
                class="active-target-wrapper"
                :style="{ left: coords.x + '%', top: coords.y + '%' }"
            >
                <!-- Anillo de impacto / diana en el punto exacto -->
                <div class="target-crosshair"></div>
                <div class="target-pulse"></div>

                <!-- Marcador de ubicación con punta inferior en (0,0) -->
                <div class="pin-svg-container">
                    <svg viewBox="0 0 24 24" fill="#e30513" stroke="#ffffff" stroke-width="1.2" width="28" height="28" class="marker-svg">
                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
                        <circle cx="12" cy="9" r="2.6" fill="#ffffff" stroke="none"/>
                    </svg>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import { ref, computed } from 'vue';

export default {
    name: 'CampusMapPicker',
    props: {
        modelValueX: {
            type: [Number, null],
            default: null
        },
        modelValueY: {
            type: [Number, null],
            default: null
        },
        label: {
            type: String,
            default: ''
        },
        espacios: {
            type: Array,
            default: () => []
        },
        currentId: {
            type: [Number, null],
            default: null
        }
    },
    emits: ['update:modelValueX', 'update:modelValueY'],
    setup(props, { emit }) {
        const mapContainer = ref(null);
        const mapImgRef = ref(null);
        const mapImage = '/Imagenes/MapaFESC.jpg';

        const coords = computed(() => ({
            x: props.modelValueX,
            y: props.modelValueY
        }));

        const otherEspacios = computed(() => {
            return props.espacios.filter(e => e.id !== props.currentId && e.map_x !== null && e.map_y !== null);
        });

        const handleMapClick = (e) => {
            const el = mapImgRef.value || mapContainer.value;
            if (!el) return;

            const rect = el.getBoundingClientRect();
            const clickX = e.clientX - rect.left;
            const clickY = e.clientY - rect.top;

            const percentX = Math.max(0, Math.min(100, (clickX / rect.width) * 100));
            const percentY = Math.max(0, Math.min(100, (clickY / rect.height) * 100));

            emit('update:modelValueX', parseFloat(percentX.toFixed(2)));
            emit('update:modelValueY', parseFloat(percentY.toFixed(2)));
        };

        const clearPoint = () => {
            emit('update:modelValueX', null);
            emit('update:modelValueY', null);
        };

        return {
            mapContainer,
            mapImgRef,
            mapImage,
            coords,
            otherEspacios,
            handleMapClick,
            clearPoint
        };
    }
};
</script>

<style scoped>
.map-picker-container {
    display: flex;
    flex-direction: column;
    gap: 8px;
    width: 100%;
}

.map-picker-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.8rem;
    color: var(--admin-text-muted, #9ca3af);
    flex-wrap: wrap;
    gap: 6px;
}

.instruction {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 500;
}

.header-icon {
    color: #e30513;
}

.header-controls {
    display: flex;
    align-items: center;
    gap: 8px;
}

.coord-badge {
    background: rgba(227, 5, 19, 0.15);
    color: #f87171;
    border: 1px solid rgba(227, 5, 19, 0.3);
    padding: 2px 8px;
    border-radius: 6px;
    font-weight: 600;
    font-size: 0.75rem;
    font-family: monospace;
}

.btn-clear-point {
    background: transparent;
    border: 1px solid rgba(239, 68, 68, 0.4);
    border-radius: 6px;
    padding: 2px 8px;
    font-size: 0.75rem;
    cursor: pointer;
    color: #ef4444;
    transition: all 0.2s;
}

.btn-clear-point:hover {
    background: rgba(239, 68, 68, 0.15);
    border-color: #ef4444;
}

.map-viewport {
    position: relative;
    width: 100%;
    border-radius: 10px;
    overflow: hidden;
    border: 1px solid var(--admin-border, #374151);
    background: #0f172a;
    cursor: crosshair;
    user-select: none;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.map-bg {
    width: 100%;
    height: auto;
    display: block;
    pointer-events: none;
}

/* Otros puntos */
.other-pin-wrapper {
    position: absolute;
    transform: translate(-50%, -50%);
    pointer-events: none;
}

.other-circle {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #0ea5e9;
    border: 2px solid #ffffff;
    box-shadow: 0 1px 3px rgba(0,0,0,0.5);
    opacity: 0.8;
}

/* Punto actual seleccionado */
.active-target-wrapper {
    position: absolute;
    pointer-events: none;
    z-index: 30;
}

/* El punto exacto de clic (0,0) coincide con la base de la punta */
.pin-svg-container {
    position: absolute;
    left: 0;
    top: 0;
    /* La punta del icono SVG esta en (12, 22) de su viewBox de 24x24. */
    /* Desplazamos exactamente 50% horizontal y 91.6% vertical para que la punta caiga en el clic */
    transform: translate(-50%, -91.66%);
    filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.7));
}

.marker-svg {
    display: block;
    animation: gentleBob 1.2s infinite alternate ease-in-out;
}

@keyframes gentleBob {
    0% { transform: translateY(0); }
    100% { transform: translateY(-3px); }
}

/* Diana circular en el suelo donde se hizo clic */
.target-crosshair {
    position: absolute;
    left: 0;
    top: 0;
    width: 6px;
    height: 6px;
    transform: translate(-50%, -50%);
    background: #ffffff;
    border: 1.5px solid #e30513;
    border-radius: 50%;
    box-shadow: 0 0 4px rgba(0,0,0,0.8);
}

.target-pulse {
    position: absolute;
    left: 0;
    top: 0;
    width: 16px;
    height: 16px;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    background: rgba(227, 5, 19, 0.4);
    animation: pulseCircle 1.6s infinite ease-out;
}

@keyframes pulseCircle {
    0% { transform: translate(-50%, -50%) scale(0.4); opacity: 1; }
    100% { transform: translate(-50%, -50%) scale(2.2); opacity: 0; }
}
</style>
