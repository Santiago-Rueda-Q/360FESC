<template>
    <div :class="['admin-wrapper', theme]">
        <nav class="admin-top-nav">
            <div class="nav-left">
                <div class="brand" @click="$router.push('/')" title="Ir al Inicio" style="cursor: pointer;">
                    <img src="/favicon.svg" alt="FESC Icon" class="nav-icon">
                    <img src="/FESC.svg" alt="FESC Logo" class="nav-logo">
                </div>
            </div>

            <div class="nav-center">
                <button 
                    v-for="campus in fixedCampuses" 
                    :key="campus.slug"
                    :class="['campus-tab', { active: currentCampus === campus.slug }]"
                    @click="currentCampus = campus.slug"
                >
                    <span class="icon" v-html="Icons.MapPin"></span>
                    {{ campus.name }}
                </button>
            </div>

            <div class="nav-right">
                <button 
                    class="theme-toggle" 
                    @click="toggleTheme" 
                    :title="theme === 'dark' ? 'Modo Claro' : 'Modo Oscuro'"
                    v-html="theme === 'dark' ? Icons.Sun : Icons.Moon"
                >
                </button>

                <div class="user-dropdown">
                    <button class="user-btn" @click="showUserMenu = !showUserMenu">
                        <span class="user-avatar">A</span>
                        Admin
                    </button>
                    <div v-if="showUserMenu" class="dropdown-panel">
                        <button @click="openPasswordModal">Cambiar Contraseña</button>
                        <button @click="logout" class="logout-btn">Cerrar Sesión</button>
                    </div>
                </div>
            </div>
        </nav>

        <main class="admin-container">
            <div class="admin-header-actions">
                <h2>Gestión de Zonas: {{ currentCampusName }}</h2>
                <button class="btn-primary" @click="openZoneModal()">Nueva Zona</button>
            </div>

            <div class="zones-grid">
                <div v-for="zona in zones" :key="zona.id" class="zone-card">
                    <div class="zone-preview">
                        <img :src="zona.imagen_360" alt="Preview">
                        <div class="zone-overlay">
                            <button @click="editHotspots(zona)">Gestionar Hotspots</button>
                        </div>
                    </div>
                    <div class="zone-info">
                        <h3>{{ zona.nombre }}</h3>
                        <p>{{ zona.hotspots?.length || 0 }} Hotspots</p>
                        <div class="zone-actions">
                            <button @click="openZoneModal(zona)">Editar</button>
                            <button @click="deleteZone(zona)" class="delete">Eliminar</button>
                        </div>
                    </div>
                </div>
            </div>
        </main>

        <!-- Zone Modal -->
        <ZoneFormModal 
            v-if="showZoneModal" 
            :zona="zoneForm" 
            :campus="currentCampus"
            :allEspacios="espacios"
            @close="showZoneModal = false"
            @save="saveZone" 
        />

        <!-- Hotspot Editor Overlay -->
        <HotspotEditorModal 
            v-if="editingHotspots"
            :zone="currentZone"
            :allZones="zones"
            @close="editingHotspots = false"
            @refresh="fetchEspacios"
        />

        <!-- Custom Delete Zone Confirmation -->
        <Transition name="fade">
            <div v-if="zoneToDelete" class="custom-dialog-overlay">
                <div class="custom-dialog">
                    <div class="dialog-icon" v-html="Icons.AlertTriangle"></div>
                    <h4>¿Eliminar esta Zona?</h4>
                    <p>Estás a punto de eliminar <strong>{{ zoneToDelete.nombre }}</strong>. Esto borrará permanentemente la imagen 360 y todos sus hotspots vinculados.</p>
                    <div class="dialog-actions">
                        <button @click="zoneToDelete = null" class="btn-secondary">Cancelar</button>
                        <button @click="executeDeleteZone" class="btn-danger">Sí, Eliminar Todo</button>
                    </div>
                </div>
            </div>
        </Transition>
    </div>
</template>

<script src="./AdminDashboard.js"></script>
<style src="./AdminDashboard.css"></style>
