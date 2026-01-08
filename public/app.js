// API Base URL
const API_URL = '';

// State
let subjects = [];
let currentSubjectId = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadSubjects();
    loadAllResources();
    setupFileInput();
    setupSearchEnter();
});

// Setup search on enter key
function setupSearchEnter() {
    document.getElementById('searchInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            searchResources();
        }
    });
}

// Load Subjects
async function loadSubjects() {
    try {
        const response = await fetch(`${API_URL}/api/subjects`);
        subjects = await response.json();
        renderSubjects();
        populateSubjectDropdown();
        updateStats();
    } catch (error) {
        showToast('Failed to load subjects', 'error');
    }
}

// Render Subjects
function renderSubjects() {
    const grid = document.getElementById('subjectsGrid');
    
    if (subjects.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-folder-open"></i>
                <p>No subjects yet. Add your first subject!</p>
            </div>
        `;
        return;
    }

    grid.innerHTML = subjects.map(subject => `
        <div class="subject-card ${currentSubjectId === subject.id ? 'active' : ''}" 
             onclick="loadResourcesBySubject(${subject.id}, '${subject.name}')">
            <h3><i class="fas fa-book"></i> ${escapeHtml(subject.name)}</h3>
            <p>${escapeHtml(subject.description || 'No description')}</p>
            <span class="resource-count">
                <i class="fas fa-file-alt"></i> ${subject.resource_count} resources
            </span>
        </div>
    `).join('');
}

// Populate Subject Dropdown
function populateSubjectDropdown() {
    const select = document.getElementById('subject');
    select.innerHTML = '<option value="">Select a subject</option>' +
        subjects.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');
}

// Load All Resources
async function loadAllResources() {
    try {
        currentSubjectId = null;
        document.getElementById('resourcesTitle').textContent = 'Recent Uploads';
        
        // Remove active class from all subject cards
        document.querySelectorAll('.subject-card').forEach(card => card.classList.remove('active'));
        
        const response = await fetch(`${API_URL}/api/resources`);
        const resources = await response.json();
        renderResources(resources);
        updateStats();
    } catch (error) {
        showToast('Failed to load resources', 'error');
    }
}

// Load Resources by Subject
async function loadResourcesBySubject(subjectId, subjectName) {
    try {
        currentSubjectId = subjectId;
        document.getElementById('resourcesTitle').textContent = `${subjectName} Resources`;
        
        // Update active state on subject cards
        document.querySelectorAll('.subject-card').forEach(card => card.classList.remove('active'));
        event.currentTarget.classList.add('active');
        
        const response = await fetch(`${API_URL}/api/resources/${subjectId}`);
        const resources = await response.json();
        renderResources(resources);
        
        // Scroll to resources section
        document.getElementById('resourcesSection').scrollIntoView({ behavior: 'smooth' });
    } catch (error) {
        showToast('Failed to load resources', 'error');
    }
}

// Render Resources
function renderResources(resources) {
    const list = document.getElementById('resourcesList');
    
    if (resources.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-file-alt"></i>
                <p>No resources found. Be the first to upload!</p>
            </div>
        `;
        return;
    }

    list.innerHTML = resources.map(resource => `
        <div class="resource-card">
            <div class="resource-icon ${getFileIconClass(resource.original_name)}">
                <i class="${getFileIcon(resource.original_name)}"></i>
            </div>
            <div class="resource-info">
                <h4>${escapeHtml(resource.title)}</h4>
                <p>${escapeHtml(resource.description || 'No description')}</p>
                <div class="resource-meta">
                    <span><i class="fas fa-folder"></i> ${escapeHtml(resource.subject_name)}</span>
                    <span><i class="fas fa-user"></i> ${escapeHtml(resource.uploaded_by || 'Anonymous')}</span>
                    <span><i class="fas fa-calendar"></i> ${formatDate(resource.created_at)}</span>
                    <span><i class="fas fa-download"></i> ${resource.download_count} downloads</span>
                    <span><i class="fas fa-file"></i> ${formatFileSize(resource.file_size)}</span>
                </div>
            </div>
            <div class="resource-actions">
                <button class="btn btn-primary btn-sm" onclick="downloadResource(${resource.id})">
                    <i class="fas fa-download"></i> Download
                </button>
                <button class="btn btn-danger btn-sm" onclick="deleteResource(${resource.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

// Search Resources
async function searchResources() {
    const query = document.getElementById('searchInput').value.trim();
    
    if (!query) {
        loadAllResources();
        return;
    }

    try {
        document.getElementById('resourcesTitle').textContent = `Search Results for "${query}"`;
        currentSubjectId = null;
        document.querySelectorAll('.subject-card').forEach(card => card.classList.remove('active'));
        
        const response = await fetch(`${API_URL}/api/search?q=${encodeURIComponent(query)}`);
        const resources = await response.json();
        renderResources(resources);
    } catch (error) {
        showToast('Search failed', 'error');
    }
}

// Upload File
async function uploadFile(event) {
    event.preventDefault();
    
    const form = document.getElementById('uploadForm');
    const formData = new FormData(form);
    
    try {
        const response = await fetch(`${API_URL}/api/upload`, {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showToast('File uploaded successfully!', 'success');
            closeModal('uploadModal');
            form.reset();
            document.getElementById('selectedFile').classList.remove('active');
            loadSubjects();
            loadAllResources();
        } else {
            showToast(result.error || 'Upload failed', 'error');
        }
    } catch (error) {
        showToast('Upload failed. Please try again.', 'error');
    }
}

// Download Resource
function downloadResource(id) {
    window.location.href = `${API_URL}/api/download/${id}`;
    
    // Refresh resources after a short delay to update download count
    setTimeout(() => {
        if (currentSubjectId) {
            loadResourcesBySubject(currentSubjectId, document.getElementById('resourcesTitle').textContent.replace(' Resources', ''));
        } else {
            loadAllResources();
        }
    }, 1000);
}

// Delete Resource
async function deleteResource(id) {
    if (!confirm('Are you sure you want to delete this resource?')) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/api/resources/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showToast('Resource deleted successfully', 'success');
            loadSubjects();
            if (currentSubjectId) {
                loadResourcesBySubject(currentSubjectId, document.getElementById('resourcesTitle').textContent.replace(' Resources', ''));
            } else {
                loadAllResources();
            }
        } else {
            showToast('Failed to delete resource', 'error');
        }
    } catch (error) {
        showToast('Failed to delete resource', 'error');
    }
}

// Add Subject
async function addSubject(event) {
    event.preventDefault();
    
    const name = document.getElementById('subjectName').value.trim();
    const description = document.getElementById('subjectDescription').value.trim();
    
    try {
        const response = await fetch(`${API_URL}/api/subjects`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, description })
        });
        
        if (response.ok) {
            showToast('Subject added successfully!', 'success');
            closeModal('addSubjectModal');
            document.getElementById('addSubjectForm').reset();
            loadSubjects();
        } else {
            const result = await response.json();
            showToast(result.error || 'Failed to add subject', 'error');
        }
    } catch (error) {
        showToast('Failed to add subject', 'error');
    }
}

// Update Stats
async function updateStats() {
    try {
        const [subjectsRes, resourcesRes] = await Promise.all([
            fetch(`${API_URL}/api/subjects`),
            fetch(`${API_URL}/api/resources`)
        ]);
        
        const subjectsData = await subjectsRes.json();
        const resourcesData = await resourcesRes.json();
        
        document.getElementById('totalSubjects').textContent = subjectsData.length;
        document.getElementById('totalResources').textContent = resourcesData.length;
        
        const totalDownloads = resourcesData.reduce((sum, r) => sum + (r.download_count || 0), 0);
        document.getElementById('totalDownloads').textContent = totalDownloads;
    } catch (error) {
        console.error('Failed to update stats:', error);
    }
}

// Modal Functions
function openUploadModal() {
    document.getElementById('uploadModal').classList.add('active');
}

function openAddSubjectModal() {
    document.getElementById('addSubjectModal').classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Close modal when clicking outside
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
});

// Setup File Input
function setupFileInput() {
    const fileInput = document.getElementById('file');
    const selectedFile = document.getElementById('selectedFile');
    
    fileInput.addEventListener('change', () => {
        if (fileInput.files.length > 0) {
            const file = fileInput.files[0];
            selectedFile.innerHTML = `
                <i class="${getFileIcon(file.name)}"></i>
                <span>${escapeHtml(file.name)} (${formatFileSize(file.size)})</span>
            `;
            selectedFile.classList.add('active');
        } else {
            selectedFile.classList.remove('active');
        }
    });
}

// Utility Functions
function getFileIcon(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const icons = {
        pdf: 'fas fa-file-pdf',
        doc: 'fas fa-file-word',
        docx: 'fas fa-file-word',
        ppt: 'fas fa-file-powerpoint',
        pptx: 'fas fa-file-powerpoint',
        txt: 'fas fa-file-alt',
        xls: 'fas fa-file-excel',
        xlsx: 'fas fa-file-excel',
        jpg: 'fas fa-file-image',
        jpeg: 'fas fa-file-image',
        png: 'fas fa-file-image'
    };
    return icons[ext] || 'fas fa-file';
}

function getFileIconClass(filename) {
    const ext = filename.split('.').pop().toLowerCase();
    const classes = {
        pdf: 'pdf',
        doc: 'doc',
        docx: 'doc',
        ppt: 'ppt',
        pptx: 'ppt',
        txt: 'txt',
        xls: 'excel',
        xlsx: 'excel',
        jpg: 'image',
        jpeg: 'image',
        png: 'image'
    };
    return classes[ext] || 'txt';
}

function formatFileSize(bytes) {
    if (!bytes) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Toast Notification
function showToast(message, type = 'success') {
    // Remove existing toast
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        <span>${escapeHtml(message)}</span>
    `;
    
    document.body.appendChild(toast);
    
    // Trigger animation
    setTimeout(() => toast.classList.add('active'), 10);
    
    // Auto remove
    setTimeout(() => {
        toast.classList.remove('active');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
