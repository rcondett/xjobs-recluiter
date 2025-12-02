// Variables globales
let selectedFiles = [];
let processedResults = [];
let charts = {};

// Inicialización
$(document).ready(function() {
    initNavigation();
    initFileUpload();
    loadDashboard();
    loadDatabase();
});

// Navegación entre secciones
function initNavigation() {
    $('.nav-item').click(function() {
        $('.nav-item').removeClass('active');
        $(this).addClass('active');
        
        const section = $(this).data('section');
        $('.content-section').removeClass('active');
        $(`#${section}`).addClass('active');
        
        if (section === 'dashboard') {
            loadDashboard();
        } else if (section === 'database') {
            loadDatabase();
        }
    });
}

// Configuración de carga de archivos
function initFileUpload() {
    const dropZone = $('#dropZone');
    const fileInput = $('#fileInput');
    
    // Click en zona de drop
    dropZone.click(() => fileInput.click());
    
    // Prevenir comportamiento por defecto
    dropZone.on('drag dragstart dragend dragover dragenter dragleave drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
    });
    
    // Efectos visuales
    dropZone.on('dragover dragenter', () => dropZone.addClass('dragover'));
    dropZone.on('dragleave dragend drop', () => dropZone.removeClass('dragover'));
    
    // Drop de archivos
    dropZone.on('drop', (e) => {
        const files = e.originalEvent.dataTransfer.files;
        handleFiles(files);
    });
    
    // Selección de archivos
    fileInput.change((e) => handleFiles(e.target.files));
    
    // Procesar archivos
    $('#processBtn').click(processFiles);
    
    // Guardar resultados
    $('#saveAllBtn').click(saveAllCandidates);
    
    // Filtros
    $('#applyFilters').click(applyResultFilters);
    $('#clearFilters').click(clearResultFilters);
}

// Manejar archivos seleccionados
function handleFiles(files) {
    if (files.length > 300) {
        alert('Máximo 300 archivos permitidos');
        return;
    }
    
    selectedFiles = Array.from(files);
    displaySelectedFiles();
    $('#processBtn').show();
}

// Mostrar archivos seleccionados
function displaySelectedFiles() {
    const container = $('#selectedFiles');
    container.empty();
    
    if (selectedFiles.length === 0) {
        $('#processBtn').hide();
        return;
    }
    
    container.append(`<h5 class="mt-3">Archivos seleccionados: ${selectedFiles.length}</h5>`);
    
    selectedFiles.forEach((file, index) => {
        const fileItem = $(`
            <div class="file-item">
                <div>
                    <i class="bi bi-file-earmark"></i>
                    <strong>${file.name}</strong>
                    <span class="text-muted ms-2">(${formatFileSize(file.size)})</span>
                </div>
                <button class="btn btn-sm btn-danger" onclick="removeFile(${index})">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        `);
        container.append(fileItem);
    });
}

// Eliminar archivo de la lista
function removeFile(index) {
    selectedFiles.splice(index, 1);
    displaySelectedFiles();
}

// Formatear tamaño de archivo
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Procesar archivos
async function processFiles() {
    if (selectedFiles.length === 0) return;
    
    const formData = new FormData();
    selectedFiles.forEach(file => formData.append('files[]', file));
    
    // Mostrar progreso
    $('#progressContainer').show();
    $('#processBtn').prop('disabled', true);
    updateProgress(0, 'Iniciando procesamiento...');
    
    try {
        const response = await fetch('/upload', {
            method: 'POST',
            body: formData
        });
        
        updateProgress(50, 'Analizando con IA...');
        
        const result = await response.json();
        
        updateProgress(100, 'Completado!');
        
        if (result.success) {
            processedResults = result.results;
            displayResults(result);
            
            setTimeout(() => {
                $('#progressContainer').fadeOut();
                $('#resultsSection').fadeIn();
            }, 1000);
        } else {
            alert('Error en el procesamiento');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al procesar archivos');
    } finally {
        $('#processBtn').prop('disabled', false);
    }
}

// Actualizar barra de progreso
function updateProgress(percent, text) {
    $('#progressBar').css('width', percent + '%');
    $('#progressPercent').text(percent + '%');
    $('#progressText').text(text);
}

// Mostrar resultados
function displayResults(data) {
    const tbody = $('#resultsTableBody');
    tbody.empty();
    
    // Actualizar filtros de categoría
    const categories = [...new Set(data.results.map(r => r.categoria))];
    const filterSelect = $('#filterCategoria');
    filterSelect.empty().append('<option value="">Todas</option>');
    categories.forEach(cat => {
        filterSelect.append(`<option value="${cat}">${cat}</option>`);
    });
    
    // Mostrar resultados
    data.results.forEach((result, index) => {
        const row = createResultRow(result, index);
        tbody.append(row);
    });
    
    // Mostrar errores si existen
    if (data.errors && data.errors.length > 0) {
        showErrors(data.errors);
    }
}

// Crear fila de resultado
function createResultRow(result, index) {
    const scoreClass = getScoreClass(result.score_total);
    
    return $(`
        <tr>
            <td>${result.nombre} ${result.apellido}</td>
            <td><span class="badge bg-info">${result.categoria}</span></td>
            <td><span class="score-badge ${scoreClass}">${result.score_total}%</span></td>
            <td>${result.nivel_academico}%</td>
            <td>${result.estabilidad_laboral}%</td>
            <td>${result.experiencia_laboral}%</td>
            <td>${result.skills_score}%</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="viewDetails(${index})">
                    <i class="bi bi-eye"></i> Ver
                </button>
                <button class="btn btn-sm btn-danger" onclick="removeResult(${index})">
                    <i class="bi bi-trash"></i>
                </button>
            </td>
        </tr>
    `);
}

// Obtener clase de score
function getScoreClass(score) {
    if (score >= 80) return 'score-excellent';
    if (score >= 60) return 'score-good';
    if (score >= 40) return 'score-regular';
    return 'score-low';
}

// Ver detalles del candidato
function viewDetails(index) {
    const result = processedResults[index];
    const analysis = result.analisis_completo;
    
    const content = `
        <div class="detail-section">
            <h4><i class="bi bi-person-badge"></i> Información Personal</h4>
            <p><strong>Nombre:</strong> ${result.nombre} ${result.apellido}</p>
            <p><strong>Email:</strong> ${result.email || 'No especificado'}</p>
            <p><strong>Teléfono:</strong> ${result.telefono || 'No especificado'}</p>
            <p><strong>Categoría:</strong> ${result.categoria}</p>
        </div>
        
        <div class="detail-section">
            <h4><i class="bi bi-mortarboard"></i> Nivel Académico (${result.nivel_academico}%)</h4>
            <p><strong>Detalles:</strong> ${analysis.nivel_academico.detalles}</p>
            <p><strong>Justificación:</strong> ${analysis.nivel_academico.justificacion}</p>
        </div>
        
        <div class="detail-section">
            <h4><i class="bi bi-briefcase"></i> Estabilidad Laboral (${result.estabilidad_laboral}%)</h4>
            <p><strong>Detalles:</strong> ${analysis.estabilidad_laboral.detalles}</p>
            <p><strong>Justificación:</strong> ${analysis.estabilidad_laboral.justificacion}</p>
        </div>
        
        <div class="detail-section">
            <h4><i class="bi bi-graph-up"></i> Experiencia Laboral (${result.experiencia_laboral}%)</h4>
            <p><strong>Detalles:</strong> ${analysis.experiencia_laboral.detalles}</p>
            <p><strong>Años de experiencia:</strong> ${analysis.experiencia_laboral.años_experiencia || 'N/A'}</p>
            <p><strong>Justificación:</strong> ${analysis.experiencia_laboral.justificacion}</p>
        </div>
        
        <div class="detail-section">
            <h4><i class="bi bi-tools"></i> Skills y Habilidades (${result.skills_score}%)</h4>
            <p><strong>Habilidades Técnicas:</strong> ${analysis.skills.habilidades_tecnicas.join(', ')}</p>
            <p><strong>Certificaciones:</strong> ${analysis.skills.certificaciones.join(', ') || 'Ninguna'}</p>
            <p><strong>Idiomas:</strong> ${analysis.skills.idiomas.join(', ') || 'No especificado'}</p>
            <p><strong>Justificación:</strong> ${analysis.skills.justificacion}</p>
        </div>
        
        <div class="detail-section">
            <h4><i class="bi bi-file-check"></i> Análisis ATS (${analysis.analisis_ats.cumplimiento}%)</h4>
            <p><strong>Palabras Clave:</strong> ${analysis.analisis_ats.palabras_clave.join(', ')}</p>
            <p><strong>Formato:</strong> ${analysis.analisis_ats.formato}</p>
            <p><strong>Recomendaciones:</strong></p>
            <ul>
                ${analysis.analisis_ats.recomendaciones.map(r => `<li>${r}</li>`).join('')}
            </ul>
        </div>
        
        <div class="detail-section">
            <h4><i class="bi bi-star"></i> Score Total: ${result.score_total}%</h4>
            <div class="progress" style="height: 30px;">
                <div class="progress-bar ${getScoreClass(result.score_total)}" 
                     style="width: ${result.score_total}%">${result.score_total}%</div>
            </div>
        </div>
    `;
    
    $('#detailsContent').html(content);
    $('#detailsModal').modal('show');
}

// Eliminar resultado
function removeResult(index) {
    if (confirm('¿Eliminar este candidato de la lista?')) {
        processedResults.splice(index, 1);
        displayResults({ results: processedResults, errors: [] });
    }
}

// Guardar todos los candidatos
async function saveAllCandidates() {
    if (processedResults.length === 0) return;
    
    try {
        const response = await fetch('/save-candidates', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ candidates: processedResults })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert(result.message);
            processedResults = [];
            $('#resultsSection').hide();
            $('#selectedFiles').empty();
            $('#processBtn').hide();
            selectedFiles = [];
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al guardar candidatos');
    }
}

// Aplicar filtros a resultados
function applyResultFilters() {
    const categoria = $('#filterCategoria').val();
    const academico = parseFloat($('#filterAcademico').val()) || 0;
    const estabilidad = parseFloat($('#filterEstabilidad').val()) || 0;
    const experiencia = parseFloat($('#filterExperiencia').val()) || 0;
    
    const filtered = processedResults.filter(r => {
        return (!categoria || r.categoria === categoria) &&
               r.nivel_academico >= academico &&
               r.estabilidad_laboral >= estabilidad &&
               r.experiencia_laboral >= experiencia;
    });
    
    displayResults({ results: filtered, errors: [] });
}

// Limpiar filtros
function clearResultFilters() {
    $('#filterCategoria').val('');
    $('#filterAcademico').val('');
    $('#filterEstabilidad').val('');
    $('#filterExperiencia').val('');
    displayResults({ results: processedResults, errors: [] });
}

// Cargar Dashboard
async function loadDashboard() {
    try {
        const response = await fetch('/get-statistics');
        const data = await response.json();
        
        if (data.success) {
            updateStatistics(data.statistics);
            createCharts(data.statistics);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// Actualizar estadísticas
function updateStatistics(stats) {
    $('#totalCandidatos').text(stats.total_candidatos);
    $('#scorePromedio').text(stats.score_promedio.toFixed(1));
    $('#totalCategorias').text(stats.categorias.length);
}

// Crear gráficos
function createCharts(stats) {
    // Destruir gráficos existentes
    Object.values(charts).forEach(chart => chart.destroy());
    charts = {};
    
    // Gráfico de categorías
    const categoriaCtx = document.getElementById('categoriaChart').getContext('2d');
    charts.categoria = new Chart(categoriaCtx, {
        type: 'bar',
        data: {
            labels: stats.categorias.map(c => c.categoria),
            datasets: [{
                label: 'Candidatos',
                data: stats.categorias.map(c => c.count),
                backgroundColor: 'rgba(99, 102, 241, 0.8)',
                borderColor: 'rgba(99, 102, 241, 1)',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            }
        }
    });
    
    // Gráfico de scores
    const scoreCtx = document.getElementById('scoreChart').getContext('2d');
    charts.score = new Chart(scoreCtx, {
        type: 'doughnut',
        data: {
            labels: stats.rangos_score.map(r => r.rango),
            datasets: [{
                data: stats.rangos_score.map(r => r.count),
                backgroundColor: [
                    'rgba(16, 185, 129, 0.8)',
                    'rgba(59, 130, 246, 0.8)',
                    'rgba(245, 158, 11, 0.8)',
                    'rgba(239, 68, 68, 0.8)'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
    
    // Gráfico de métricas
    const metricasCtx = document.getElementById('metricasChart').getContext('2d');
    charts.metricas = new Chart(metricasCtx, {
        type: 'bar',
        data: {
            labels: ['Académico', 'Estabilidad', 'Experiencia', 'Skills'],
            datasets: [{
                label: 'Promedio',
                data: [
                    stats.promedios_metricas.avg_academico,
                    stats.promedios_metricas.avg_estabilidad,
                    stats.promedios_metricas.avg_experiencia,
                    stats.promedios_metricas.avg_skills
                ],
                backgroundColor: [
                    'rgba(99, 102, 241, 0.8)',
                    'rgba(236, 72, 153, 0.8)',
                    'rgba(16, 185, 129, 0.8)',
                    'rgba(245, 158, 11, 0.8)'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, max: 100 }
            }
        }
    });
    
    // Gráfico de tendencia
    const tendenciaCtx = document.getElementById('tendenciaChart').getContext('2d');
    charts.tendencia = new Chart(tendenciaCtx, {
        type: 'line',
        data: {
            labels: stats.tendencia.map(t => t.fecha).reverse(),
            datasets: [{
                label: 'Cargas por día',
                data: stats.tendencia.map(t => t.count).reverse(),
                borderColor: 'rgba(99, 102, 241, 1)',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
    
    // Gráfico radar
    const radarCtx = document.getElementById('radarChart').getContext('2d');
    charts.radar = new Chart(radarCtx, {
        type: 'radar',
        data: {
            labels: ['Académico', 'Estabilidad Laboral', 'Experiencia', 'Skills'],
            datasets: [{
                label: 'Promedio General',
                data: [
                    stats.promedios_metricas.avg_academico,
                    stats.promedios_metricas.avg_estabilidad,
                    stats.promedios_metricas.avg_experiencia,
                    stats.promedios_metricas.avg_skills
                ],
                backgroundColor: 'rgba(99, 102, 241, 0.2)',
                borderColor: 'rgba(99, 102, 241, 1)',
                pointBackgroundColor: 'rgba(99, 102, 241, 1)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                r: {
                    beginAtZero: true,
                    max: 100
                }
            }
        }
    });
}

// Cargar base de datos
async function loadDatabase() {
    try {
        const response = await fetch('/get-candidates');
        const data = await response.json();
        
        if (data.success) {
            displayDatabaseTable(data.candidates);
            updateDatabaseFilters(data.candidates);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// Actualizar filtros de base de datos
function updateDatabaseFilters(candidates) {
    const categories = [...new Set(candidates.map(c => c.categoria))];
    const select = $('#dbFilterCategoria');
    select.empty().append('<option value="">Todas</option>');
    categories.forEach(cat => {
        select.append(`<option value="${cat}">${cat}</option>`);
    });
}

// Mostrar tabla de base de datos
function displayDatabaseTable(candidates) {
    const tbody = $('#databaseTableBody');
    tbody.empty();
    
    candidates.forEach(candidate => {
        const scoreClass = getScoreClass(candidate.score_total);
        const fecha = new Date(candidate.fecha_carga).toLocaleDateString();
        
        const row = $(`
            <tr>
                <td>${candidate.id}</td>
                <td>${candidate.nombre} ${candidate.apellido}</td>
                <td><span class="badge bg-info">${candidate.categoria}</span></td>
                <td>${candidate.email || 'N/A'}</td>
                <td><span class="score-badge ${scoreClass}">${candidate.score_total}%</span></td>
                <td>${candidate.nivel_academico}%</td>
                <td>${candidate.estabilidad_laboral}%</td>
                <td>${candidate.experiencia_laboral}%</td>
                <td>${candidate.skills_score}%</td>
                <td>${fecha}</td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="viewDatabaseDetails(${candidate.id})">
                        <i class="bi bi-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteCandidate(${candidate.id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>
        `);
        tbody.append(row);
    });
}

// Ver detalles de base de datos
async function viewDatabaseDetails(id) {
    try {
        const response = await fetch(`/get-candidate/${id}`);
        const data = await response.json();
        
        if (data.success) {
            const candidate = data.candidate;
            const analysis = candidate.analisis_ats;
            
            const content = `
                <div class="detail-section">
                    <h4><i class="bi bi-person-badge"></i> Información Personal</h4>
                    <p><strong>ID:</strong> ${candidate.id}</p>
                    <p><strong>Nombre:</strong> ${candidate.nombre} ${candidate.apellido}</p>
                    <p><strong>Email:</strong> ${candidate.email || 'No especificado'}</p>
                    <p><strong>Teléfono:</strong> ${candidate.telefono || 'No especificado'}</p>
                    <p><strong>Categoría:</strong> ${candidate.categoria}</p>
                    <p><strong>Archivo:</strong> ${candidate.nombre_archivo}</p>
                    <p><strong>Fecha de carga:</strong> ${new Date(candidate.fecha_carga).toLocaleString()}</p>
                </div>
                
                <div class="detail-section">
                    <h4><i class="bi bi-graph-up"></i> Scores</h4>
                    <p><strong>Nivel Académico:</strong> ${candidate.nivel_academico}%</p>
                    <p><strong>Estabilidad Laboral:</strong> ${candidate.estabilidad_laboral}%</p>
                    <p><strong>Experiencia Laboral:</strong> ${candidate.experiencia_laboral}%</p>
                    <p><strong>Skills:</strong> ${candidate.skills_score}%</p>
                    <p><strong>Score Total:</strong> ${candidate.score_total}%</p>
                </div>
                
                <div class="detail-section">
                    <h4><i class="bi bi-file-text"></i> Texto Completo del CV</h4>
                    <div style="max-height: 300px; overflow-y: auto; background: #f8f9fa; padding: 15px; border-radius: 5px;">
                        <pre style="white-space: pre-wrap;">${candidate.texto_completo}</pre>
                    </div>
                </div>
            `;
            
            $('#detailsContent').html(content);
            $('#detailsModal').modal('show');
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// Eliminar candidato
async function deleteCandidate(id) {
    if (!confirm('¿Está seguro de eliminar este candidato?')) return;
    
    try {
        const response = await fetch(`/delete-candidate/${id}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(data.message);
            loadDatabase();
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al eliminar candidato');
    }
}

// Aplicar filtros de base de datos
$('#dbApplyFilters').click(async function() {
    const search = $('#dbSearch').val();
    const categoria = $('#dbFilterCategoria').val();
    const academico = $('#dbFilterAcademico').val();
    const estabilidad = $('#dbFilterEstabilidad').val();
    const experiencia = $('#dbFilterExperiencia').val();
    
    let url = '/get-candidates?';
    const params = [];
    
    if (search) params.push(`search=${encodeURIComponent(search)}`);
    if (categoria) params.push(`categoria=${encodeURIComponent(categoria)}`);
    if (academico) params.push(`nivel_academico_min=${academico}`);
    if (estabilidad) params.push(`estabilidad_min=${estabilidad}`);
    if (experiencia) params.push(`experiencia_min=${experiencia}`);
    
    url += params.join('&');
    
    try {
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success) {
            displayDatabaseTable(data.candidates);
        }
    } catch (error) {
        console.error('Error:', error);
    }
});

// Limpiar filtros de base de datos
$('#dbClearFilters').click(function() {
    $('#dbSearch').val('');
    $('#dbFilterCategoria').val('');
    $('#dbFilterAcademico').val('');
    $('#dbFilterEstabilidad').val('');
    $('#dbFilterExperiencia').val('');
    loadDatabase();
});

// Actualizar base de datos
$('#refreshDbBtn').click(loadDatabase);

// Mostrar errores
function showErrors(errors) {
    if (errors.length > 0) {
        let errorHtml = '<div class="alert alert-warning mt-3"><h5>Errores encontrados:</h5><ul>';
        errors.forEach(err => {
            errorHtml += `<li><strong>${err.filename}:</strong> ${err.error}</li>`;
        });
        errorHtml += '</ul></div>';
        $('#resultsSection').prepend(errorHtml);
    }
}