import { dataManager, currentUser } from './firebase-config.js';

class TrackerApp {
    constructor() {
        this.isOnline = navigator.onLine;
        this.entries = [];
        this.unsubscribe = null;
        
        this.initializeElements();
        this.setupEventListeners();
        this.updateConnectionStatus();
    }

    initializeElements() {
        // Status elements
        this.connectionStatus = document.getElementById('connection-status');
        this.connectionIndicator = document.getElementById('connection-indicator');
        this.connectionText = document.getElementById('connection-text');
        this.authText = document.getElementById('auth-text');
        this.syncText = document.getElementById('sync-text');

        // Form elements
        this.form = document.getElementById('data-form');
        this.titleInput = document.getElementById('title');
        this.descriptionInput = document.getElementById('description');
        this.categorySelect = document.getElementById('category');
        this.submitBtn = document.getElementById('submit-btn');
        this.submitText = document.getElementById('submit-text');
        this.submitLoading = document.getElementById('submit-loading');

        // Display elements
        this.messagesDiv = document.getElementById('messages');
        this.dataList = document.getElementById('data-list');
        
        // Stats elements
        this.totalItems = document.getElementById('total-items');
        this.syncedItems = document.getElementById('synced-items');
        this.pendingItems = document.getElementById('pending-items');
    }

    setupEventListeners() {
        // Form submission
        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleFormSubmit();
        });

        // Network status
        window.addEventListener('online', () => {
            this.isOnline = true;
            this.updateConnectionStatus();
            this.showMessage('Network connection restored', 'success');
        });

        window.addEventListener('offline', () => {
            this.isOnline = false;
            this.updateConnectionStatus();
            this.showMessage('Working offline - data will sync when connection is restored', 'error');
        });

        // Firebase ready event
        window.addEventListener('firebaseReady', (event) => {
            const { user, dataManager } = event.detail;
            this.handleFirebaseReady(user);
        });

        // Page unload - ensure data is saved
        window.addEventListener('beforeunload', () => {
            this.saveFormToLocalStorage();
        });

        // Load saved form data
        this.loadFormFromLocalStorage();
    }

    handleFirebaseReady(user) {
        this.authText.textContent = `Signed in: ${user.uid.substring(0, 8)}...`;
        this.syncText.textContent = 'Synchronized';
        
        this.loadData();
        this.startRealtimeListener();
        
        this.showMessage('Firebase connected successfully!', 'success');
    }

    async handleFormSubmit() {
        const formData = new FormData(this.form);
        const data = {
            title: formData.get('title').trim(),
            description: formData.get('description').trim(),
            category: formData.get('category')
        };

        if (!data.title) {
            this.showMessage('Please enter a title', 'error');
            return;
        }

        this.setLoading(true);

        try {
            const savedEntry = await dataManager.addData('entries', data);
            
            this.showMessage(`Entry "${data.title}" saved successfully!`, 'success');
            this.form.reset();
            this.clearFormFromLocalStorage();
            
            // Add to local array for immediate UI update
            this.entries.unshift(savedEntry);
            this.renderEntries();
            this.updateStats();
            
        } catch (error) {
            console.error('Error saving entry:', error);
            this.showMessage('Entry saved locally - will sync when online', 'error');
        } finally {
            this.setLoading(false);
        }
    }

    async loadData() {
        try {
            this.entries = await dataManager.getAllData('entries');
            this.renderEntries();
            this.updateStats();
        } catch (error) {
            console.error('Error loading data:', error);
            this.showMessage('Error loading data', 'error');
        }
    }

    startRealtimeListener() {
        if (this.unsubscribe) {
            this.unsubscribe();
        }

        this.unsubscribe = dataManager.listenToData('entries', (data) => {
            this.entries = data.sort((a, b) => 
                new Date(b.createdAt || b.updatedAt) - new Date(a.createdAt || a.updatedAt)
            );
            this.renderEntries();
            this.updateStats();
        });
    }

    renderEntries() {
        if (this.entries.length === 0) {
            this.dataList.innerHTML = `
                <div class="loading-text">
                    No entries yet. Add your first entry above! 📝
                </div>
            `;
            return;
        }

        const entriesHTML = this.entries.map(entry => `
            <div class="data-item">
                <h3>${this.escapeHtml(entry.title)}</h3>
                ${entry.description ? `<p>${this.escapeHtml(entry.description)}</p>` : ''}
                <p><strong>Category:</strong> ${this.escapeHtml(entry.category)}</p>
                <div class="meta">
                    <span class="sync-status ${entry.syncStatus || 'synced'}">
                        ${entry.syncStatus === 'pending' ? '⏳ Pending' : '✅ Synced'}
                    </span>
                    <span style="margin-left: 15px;">
                        ${entry.createdAt ? `Created: ${new Date(entry.createdAt).toLocaleString()}` : ''}
                    </span>
                    ${entry.userId ? `<span style="margin-left: 15px;">User: ${entry.userId.substring(0, 8)}...</span>` : ''}
                </div>
            </div>
        `).join('');

        this.dataList.innerHTML = entriesHTML;
    }

    updateStats() {
        const total = this.entries.length;
        const synced = this.entries.filter(entry => entry.syncStatus !== 'pending').length;
        const pending = total - synced;

        this.totalItems.textContent = total;
        this.syncedItems.textContent = synced;
        this.pendingItems.textContent = pending;
    }

    updateConnectionStatus() {
        if (this.isOnline) {
            this.connectionIndicator.className = 'status-indicator online';
            this.connectionText.textContent = 'Online';
            this.connectionStatus.className = 'status-item status-online';
        } else {
            this.connectionIndicator.className = 'status-indicator offline';
            this.connectionText.textContent = 'Offline';
            this.connectionStatus.className = 'status-item status-offline';
        }
    }

    setLoading(isLoading) {
        if (isLoading) {
            this.submitBtn.disabled = true;
            this.submitText.textContent = 'Saving...';
            this.submitLoading.classList.remove('hidden');
        } else {
            this.submitBtn.disabled = false;
            this.submitText.textContent = 'Save Entry';
            this.submitLoading.classList.add('hidden');
        }
    }

    showMessage(message, type) {
        const messageElement = document.createElement('div');
        messageElement.className = `${type}-message`;
        messageElement.textContent = message;
        
        this.messagesDiv.appendChild(messageElement);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (messageElement.parentNode) {
                messageElement.parentNode.removeChild(messageElement);
            }
        }, 5000);
    }

    // Form persistence in localStorage
    saveFormToLocalStorage() {
        const formData = {
            title: this.titleInput.value,
            description: this.descriptionInput.value,
            category: this.categorySelect.value
        };
        
        if (formData.title.trim()) {
            localStorage.setItem('tracker-form-draft', JSON.stringify(formData));
        }
    }

    loadFormFromLocalStorage() {
        const savedData = localStorage.getItem('tracker-form-draft');
        if (savedData) {
            try {
                const formData = JSON.parse(savedData);
                this.titleInput.value = formData.title || '';
                this.descriptionInput.value = formData.description || '';
                this.categorySelect.value = formData.category || 'work';
                
                if (formData.title) {
                    this.showMessage('Draft restored from previous session', 'success');
                }
            } catch (error) {
                console.error('Error loading form draft:', error);
            }
        }
    }

    clearFormFromLocalStorage() {
        localStorage.removeItem('tracker-form-draft');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Cleanup
    destroy() {
        if (this.unsubscribe) {
            this.unsubscribe();
        }
        
        // Save any form data before destroying
        this.saveFormToLocalStorage();
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.trackerApp = new TrackerApp();
    
    // Auto-save form data periodically
    setInterval(() => {
        if (window.trackerApp) {
            window.trackerApp.saveFormToLocalStorage();
        }
    }, 30000); // Every 30 seconds
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    if (window.trackerApp) {
        window.trackerApp.destroy();
    }
});
