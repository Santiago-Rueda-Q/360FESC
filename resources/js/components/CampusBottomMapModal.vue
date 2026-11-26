<template>
    <div class="bottom-map-wrapper">
        <div class="bottom-map-card">
            <!-- Header similar al modal del Politécnico/FESC -->
            <div class="map-card-header">
                <div class="header-title">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18" class="header-map-icon">
                        <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"></polygon>
                        <line x1="9" y1="3" x2="9" y2="18"></line>
                        <line x1="15" y1="6" x2="15" y2="21"></line>
                    </svg>
                    <h3>Mapa de Ubicación - Campus FESC</h3>
                </div>
                <button class="close-card-btn" @click="$emit('close')" title="Cerrar Mapa">&times;</button>
            </div>

            <!-- Contenedor del plano con marcadores -->
            <div class="map-interactive-view">
                <img :src="mapImage" alt="Plano Campus FESC" class="campus-plan-img" draggable="false" />

                <!-- Marcadores de cada zona sobre el plano -->
                <div 
                    v-for="loc in mappedLocations" 
                    :key="loc.id || loc.slug"
                    :class="['campus-map-pin', { 'current-pin': loc.slug === currentSlug }]"
                    :style="{ left: loc.map_x + '%', top: loc.map_y + '%' }"
                    @click="onSelectZone(loc)"
                    :title="'Ir a: ' + loc.name"
                >
                    <div class="pin-radar" v-if="loc.slug === currentSlug"></div>
                    <div class="pin-body">
                        <!-- Icono poligran / pin invertido similar al diseño -->
                        <div class="pin-badge">
                            <span class="pin-triangle">▼</span>
                        </div>
                    </div>
                    <span class="pin-text">{{ loc.name }}</span>
                </div>
            </div>

            <!-- Footer con Leyenda informativa de bloques -->
            <div class="map-card-footer">
                <div class="legend-items">
                    <div class="legend-item"><span class="color-box yellow"></span> Bloque C</div>
                    <div class="legend-item"><span class="color-box green"></span> Bloque A</div>
                    <div class="legend-item"><span class="color-box cyan"></span> Bloque B</div>
                    <div class="legend-item"><span class="color-box darkgreen"></span> Patio Central</div>
                </div>
                <div class="footer-brand">
                    <img src="/FESC.svg" alt="FESC" class="fesc-mini-logo" />
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import { computed } from 'vue';

export default {
    name: 'CampusBottomMapModal',
    props: {
        locations: {
            type: Array,
            default: () => []
        },
        currentSlug: {
            type: String,
            default: ''
        }
    },
    emits: ['close', 'navigate'],
    setup(props, { emit }) {
        const mapImage = '/Imagenes/MapaFESC.jpg';

        const mappedLocations = computed(() => {
            return props.locations.filter(l => l.map_x !== null && l.map_x !== undefined && l.map_y !== null && l.map_y !== undefined);
        });

        const onSelectZone = (loc) => {
            emit('navigate', loc.slug);
        };

        return {
            mapImage,
            mappedLocations,
            onSelectZone
        };
    }
};
</script>

<style scoped>
.bottom-map-wrapper {
    position: absolute;
    bottom: 24px;
    right: 24px;
    z-index: 1200;
    width: 580px;
    max-width: calc(100vw - 48px);
    pointer-events: auto;
    animation: popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes popIn {
    0% { transform: translateY(40px) scale(0.95); opacity: 0; }
    100% { transform: translateY(0) scale(1); opacity: 1; }
}

.bottom-map-card {
    background: #002d5a;
    border-radius: 12px;
    overflow: hidden;
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.15);
    display: flex;
    flex-direction: column;
}

.map-card-header {
    background: #ffffff;
    padding: 10px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 2px solid #e30513;
}

.header-title {
    display: flex;
    align-items: center;
    gap: 8px;
}

.header-title h3 {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 700;
    color: #003366;
}

.close-card-btn {
    background: #0099ff;
    color: white;
    border: none;
    font-size: 1.4rem;
    line-height: 1;
    width: 28px;
    height: 28px;
    border-radius: 4px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.2s;
}

.close-card-btn:hover {
    background: #e30513;
}

.map-interactive-view {
    position: relative;
    width: 100%;
    background: #1b3a57;
    overflow: hidden;
    user-select: none;
}

.campus-plan-img {
    width: 100%;
    height: auto;
    display: block;
}

/* Pines sobre el plano */
.campus-map-pin {
    position: absolute;
    transform: translate(-50%, -50%);
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    z-index: 10;
    transition: transform 0.2s ease;
}

.campus-map-pin:hover {
    transform: translate(-50%, -50%) scale(1.18);
    z-index: 20;
}

.pin-body {
    width: 28px;
    height: 28px;
    background: #111827;
    border: 2px solid white;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 3px 8px rgba(0, 0, 0, 0.45);
    transition: background 0.2s, border-color 0.2s;
}

.pin-triangle {
    color: white;
    font-size: 11px;
    line-height: 1;
}

.campus-map-pin:hover .pin-body {
    background: #e30513;
    border-color: #ffd700;
}

.current-pin .pin-body {
    background: #e30513;
    border-color: #ffffff;
    box-shadow: 0 0 12px #e30513;
}

.pin-radar {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 44px;
    height: 44px;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    background: rgba(227, 5, 19, 0.35);
    border: 2px solid #e30513;
    animation: radarPulse 1.8s infinite ease-out;
    pointer-events: none;
}

@keyframes radarPulse {
    0% { transform: translate(-50%, -50%) scale(0.6); opacity: 1; }
    100% { transform: translate(-50%, -50%) scale(2.2); opacity: 0; }
}

.pin-text {
    margin-top: 3px;
    background: rgba(0, 0, 0, 0.85);
    color: white;
    font-size: 0.65rem;
    font-weight: 600;
    padding: 2px 6px;
    border-radius: 4px;
    white-space: nowrap;
    border: 1px solid rgba(255, 255, 255, 0.2);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.current-pin .pin-text {
    background: #e30513;
    border-color: #ffffff;
}

/* Footer / Leyenda */
.map-card-footer {
    background: rgba(0, 30, 60, 0.95);
    padding: 8px 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.legend-items {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    font-size: 0.72rem;
    color: #e2e8f0;
}

.legend-item {
    display: flex;
    align-items: center;
    gap: 5px;
}

.color-box {
    width: 10px;
    height: 10px;
    border-radius: 2px;
}

.color-box.yellow { background: #facc15; }
.color-box.green { background: #22c55e; }
.color-box.cyan { background: #06b6d4; }
.color-box.darkgreen { background: #15803d; }

.fesc-mini-logo {
    height: 18px;
    opacity: 0.9;
}
</style>
