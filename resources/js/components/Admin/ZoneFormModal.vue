<template>
    <div class="modal-overlay" @click.self="$emit('close')">
        <div class="modal-card">
            <div class="modal-header">
                <div class="header-title-wrap">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20" class="header-action-icon">
                        <path d="M12 20h9"></path>
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                    </svg>
                    <h3>{{ isEditing ? 'Editar Zona' : 'Nueva Zona' }}</h3>
                </div>
                <button @click="$emit('close')" class="close-btn" title="Cerrar">&times;</button>
            </div>
            
            <form @submit.prevent="submit" class="modal-form">
                <div class="modal-scroll-area">
                    <div class="form-grid-layout">
                        <!-- Columna Izquierda: Datos e Imagen 360 -->
                        <div class="form-col-left">
                            <div class="form-group">
                                <label>Nombre de la Zona</label>
                                <input type="text" v-model="form.nombre" @input="generateMeta" placeholder="Ej: Pasillo A" required>
                            </div>
                            
                            <div class="form-group">
                                <label>Slug (Identificador URL)</label>
                                <input type="text" v-model="form.slug" readonly class="readonly-input">
                            </div>

                            <div class="form-group">
                                <label>Imagen 360 (Panorámica Equirrectangular)</label>
                                <ImageUploader v-model="form.imagen_360" />
                            </div>

                            <div class="form-group">
                                <label>Descripción / Meta (SEO)</label>
                                <textarea v-model="form.descripcion" rows="3" placeholder="Descripción detallada de la zona..."></textarea>
                            </div>
                        </div>

                        <!-- Columna Derecha: Posición en Plano del Campus -->
                        <div class="form-col-right">
                            <div class="form-group">
                                <label>Ubicación en el Plano del Campus</label>
                                <CampusMapPicker 
                                    v-model:modelValueX="form.map_x"
                                    v-model:modelValueY="form.map_y"
                                    :label="form.nombre"
                                    :espacios="allEspacios"
                                    :currentId="form.id"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Footer Fijo para que Guardar/Cancelar NUNCA se desborde -->
                <div class="modal-footer">
                    <button type="button" @click="$emit('close')" class="btn-secondary">Cancelar</button>
                    <button type="submit" class="btn-primary" :disabled="!form.imagen_360">Guardar Zona</button>
                </div>
            </form>
        </div>
    </div>
</template>

<script>
import { reactive, watch } from 'vue';
import ImageUploader from './ImageUploader.vue';
import CampusMapPicker from './CampusMapPicker.vue';

export default {
    name: 'ZoneFormModal',
    components: { ImageUploader, CampusMapPicker },
    props: {
        zona: {
            type: Object,
            default: () => null
        },
        campus: {
            type: String,
            required: true
        },
        allEspacios: {
            type: Array,
            default: () => []
        }
    },
    emits: ['close', 'save'],
    setup(props, { emit }) {
        const isEditing = !!props.zona?.id;
        
        const form = reactive({
            id: props.zona?.id || null,
            nombre: props.zona?.nombre || '',
            slug: props.zona?.slug || '',
            descripcion: props.zona?.descripcion || '',
            imagen_360: props.zona?.imagen_360 || '',
            map_x: props.zona?.map_x ?? null,
            map_y: props.zona?.map_y ?? null,
            campus: props.campus
        });

        // Slugify helper
        const stringToSlug = (str) => {
            return str.toLowerCase().trim()
                .replace(/[^\w\s-]/g, '')
                .replace(/[\s_-]+/g, '-')
                .replace(/^-+|-+$/g, '');
        };

        const generateMeta = () => {
            if (!isEditing || (isEditing && form.nombre !== props.zona?.nombre)) {
                form.slug = stringToSlug(form.nombre);
                
                if (!form.descripcion || form.descripcion === `Vista panorámica de ${props.zona?.nombre}`) {
                    form.descripcion = `Vista panorámica interactiva de ${form.nombre} en la sede ${props.campus.toUpperCase()}.`;
                }
            }
        };

        const submit = () => {
            if (!form.imagen_360) {
                alert("Debes subir una imagen 360 antes de guardar.");
                return;
            }
            emit('save', { ...form });
        };

        return {
            isEditing,
            form,
            generateMeta,
            submit
        };
    }
};
</script>

<style scoped>
.modal-overlay {
    position: fixed;
    top: 0; left: 0; width: 100vw; height: 100vh;
    background: rgba(0,0,0,0.7);
    backdrop-filter: blur(6px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1100;
    padding: 1.5rem;
}

.modal-card {
    background: var(--admin-surface, #141414);
    width: 100%;
    max-width: 980px;
    max-height: 90vh;
    border-radius: 16px;
    border: 1px solid var(--admin-border, #2a2a2a);
    box-shadow: 0 24px 48px rgba(0,0,0,0.6);
    color: var(--admin-text, #fff);
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

.modal-header {
    padding: 1.25rem 1.5rem;
    border-bottom: 1px solid var(--admin-border, #2a2a2a);
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: var(--admin-surface, #141414);
    flex-shrink: 0;
}

.header-title-wrap {
    display: flex;
    align-items: center;
    gap: 10px;
}

.header-action-icon {
    color: #e30513;
}

.modal-header h3 {
    margin: 0;
    font-size: 1.2rem;
    font-weight: 600;
}

.close-btn {
    background: transparent;
    border: none;
    color: var(--admin-text-muted, #9ca3af);
    font-size: 1.6rem;
    cursor: pointer;
    line-height: 1;
    transition: color 0.2s;
}

.close-btn:hover {
    color: #e30513;
}

.modal-form {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0; /* Crucial para flex-scroll */
    overflow: hidden;
}

.modal-scroll-area {
    padding: 1.5rem;
    overflow-y: auto;
    flex: 1;
}

/* Scrollbar estilizada */
.modal-scroll-area::-webkit-scrollbar {
    width: 6px;
}
.modal-scroll-area::-webkit-scrollbar-thumb {
    background: #374151;
    border-radius: 4px;
}

/* Layout Grid Responsive: 2 columnas en pantallas medianas y grandes, 1 en móviles */
.form-grid-layout {
    display: grid;
    grid-template-columns: 1fr 1.2fr;
    gap: 1.5rem;
    align-items: start;
}

@media (max-width: 820px) {
    .form-grid-layout {
        grid-template-columns: 1fr;
    }
}

.form-col-left, .form-col-right {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
}

.form-group {
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
}

.form-group label {
    font-size: 0.85rem;
    font-weight: 600;
    color: var(--admin-text-muted, #9ca3af);
}

.form-group input, .form-group textarea {
    padding: 0.75rem 0.9rem;
    background: var(--admin-bg, #0a0a0a);
    border: 1px solid var(--admin-border, #333333);
    border-radius: 8px;
    color: var(--admin-text, #ffffff);
    font-size: 0.9rem;
    transition: border-color 0.2s;
}

.form-group input:focus, .form-group textarea:focus {
    border-color: #e30513;
    outline: none;
}

.readonly-input {
    opacity: 0.65;
    background: #111111 !important;
    cursor: not-allowed;
}

/* Footer Fijo Siempre Visible */
.modal-footer {
    display: flex;
    gap: 1rem;
    justify-content: flex-end;
    align-items: center;
    padding: 1rem 1.5rem;
    border-top: 1px solid var(--admin-border, #2a2a2a);
    background: var(--admin-surface, #141414);
    flex-shrink: 0;
}

.btn-secondary {
    background: #262626;
    color: #ffffff;
    border: 1px solid #3a3a3a;
    padding: 8px 18px;
    border-radius: 8px;
    font-size: 0.9rem;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.2s;
}

.btn-secondary:hover {
    background: #333333;
}

.btn-primary {
    background: #e30513;
    color: #ffffff;
    border: none;
    padding: 8px 22px;
    border-radius: 8px;
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s, opacity 0.2s;
}

.btn-primary:hover:not(:disabled) {
    background: #c50410;
}

.btn-primary:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}
</style>
