import React, { useState, useEffect } from 'react';
import { 
  app, 
  db, 
  auth, 
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  firebaseConfig 
} from '../firebase-config.js';
import { doc, getDoc, setDoc, updateDoc, onSnapshot, collection, query, where, addDoc, getDocs, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import W4Form from './W4Form.jsx';

// Firebase Storage for file uploads
const storage = getStorage(app);

// Fallback access code (for backward compatibility)
const RECRUITER_ACCESS_CODE = 'accurate2024';

// Main App component
export default function App() {
  // State for Firebase services and user data - using imported instances
  const [userId, setUserId] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  // State for the application's view - expanded ATS modules
  const [currentView, setCurrentView] = useState('dashboard');
  const [activeModule, setActiveModule] = useState('dashboard');
  
  // State for ATS data management
  const [jobs, setJobs] = useState([]);
  const [clients, setClients] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [placements, setPlacements] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [invoices, setInvoices] = useState([]);
  
  // State for forms and modals
  const [showJobForm, setShowJobForm] = useState(false);
  const [showClientForm, setShowClientForm] = useState(false);
  const [showCandidateForm, setShowCandidateForm] = useState(false);
  const [showPlacementForm, setShowPlacementForm] = useState(false);
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  
  // State for filters and search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  // Authentication state variables
  const [isRecruiterUnlocked, setIsRecruiterUnlocked] = useState(false);
  const [showAccessForm, setShowAccessForm] = useState(false);
  const [accessCode, setAccessCode] = useState('');
  const [showLoginForm, setShowLoginForm] = useState(false);
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  // Message notification state
  const [message, setMessage] = useState({ text: '', isError: false, show: false });

  // Helper function to convert 24-hour time to 12-hour format
  const convertTo12Hour = (time24) => {
    if (!time24) return '';
    
    const [hours, minutes] = time24.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
    
    return `${hour12}:${minutes} ${ampm}`;
  };

  // Function to show a temporary message notification
  const showMessage = (text, isError = false) => {
    setMessage({ text, isError, show: true });
    
    setTimeout(() => {
      setMessage(prev => ({ ...prev, show: false }));
    }, 3000);
    
    setTimeout(() => {
      setMessage({ text: '', isError: false, show: false });
    }, 3300);
  };

  // Initialize Firebase and handle authentication
  useEffect(() => {
    // Firebase is already initialized from our config file
    // Just set the auth ready state
    setIsAuthReady(true);
  }, []);

  // Firebase Auth State Listener
  useEffect(() => {
    if (auth) {
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user) {
          // User is signed in
          setIsAuthenticated(true);
          setCurrentUser(user.email ? user.email.split('@')[0] : 'user');
          setIsRecruiterUnlocked(true);
          
          // Store authentication in sessionStorage
          sessionStorage.setItem('isAuthenticated', 'true');
          sessionStorage.setItem('currentUser', user.email || 'user');
          sessionStorage.setItem('recruiterAccess', 'granted');
          sessionStorage.setItem('firebaseUid', user.uid);
          
          console.log("User authenticated:", user.uid);
        } else {
          // User is signed out
          setIsAuthenticated(false);
          setCurrentUser(null);
          setIsRecruiterUnlocked(false);
          setCurrentView('candidate');
          
          // Clear session storage
          sessionStorage.removeItem('isAuthenticated');
          sessionStorage.removeItem('currentUser');
          sessionStorage.removeItem('recruiterAccess');
          sessionStorage.removeItem('firebaseUid');
          
          console.log("User signed out");
        }
      });

      return () => unsubscribe(); // Cleanup subscription on unmount
    }
  }, [auth]);

  // Function to handle recruiter access
  const handleRecruiterAccess = () => {
    if (accessCode === RECRUITER_ACCESS_CODE) {
      setIsRecruiterUnlocked(true);
      setCurrentView('recruiter');
      setShowAccessForm(false);
      setAccessCode('');
      
      // Store access in sessionStorage (valid for current session only)
      sessionStorage.setItem('recruiterAccess', 'granted');
    } else {
      alert('Invalid access code. Please try again.');
      setAccessCode('');
    }
  };

  // Username/Password Authentication Functions
  const handleLogin = async () => {
    const { username, password } = loginData;
    
    try {
      // Use username as email (or you can modify this to accept email directly)
      const email = username.includes('@') ? username : `${username}@accuratetracker.com`;
      
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      setIsAuthenticated(true);
      setCurrentUser(user.email.split('@')[0]); // Use email prefix as username
      setIsRecruiterUnlocked(true);
      setCurrentView('recruiter');
      setShowLoginForm(false);
      setLoginData({ username: '', password: '' });
      setLoginError('');
      
      // Store authentication in sessionStorage
      sessionStorage.setItem('isAuthenticated', 'true');
      sessionStorage.setItem('currentUser', user.email);
      sessionStorage.setItem('recruiterAccess', 'granted');
      sessionStorage.setItem('firebaseUid', user.uid);
      
      showMessage("Login successful! Welcome back.");
      console.log("Firebase Auth successful:", user.uid);
    } catch (error) {
      console.error("Firebase Auth error:", error);
      setLoginError(`Login failed: ${error.message}`);
      showMessage(`Login failed: ${error.message}`, true);
      setLoginData({ ...loginData, password: '' }); // Clear password only
    }
  };

  // Handle logout
  const handleLogout = async () => {
    try {
      await signOut(auth);
      
      setIsAuthenticated(false);
      setCurrentUser(null);
      setIsRecruiterUnlocked(false);
      setCurrentView('candidate');
      setLoginData({ username: '', password: '' });
      setLoginError('');
      
      // Clear session storage
      sessionStorage.removeItem('isAuthenticated');
      sessionStorage.removeItem('currentUser');
      sessionStorage.removeItem('recruiterAccess');
      sessionStorage.removeItem('firebaseUid');
      
      console.log("Firebase logout successful");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // Function to logout recruiter (updated)
  const handleRecruiterLogout = () => {
    handleLogout(); // Use the new comprehensive logout function
  };

  // Show a loading state until Firebase is ready
  if (!isAuthReady) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200">
        <div className="flex flex-col items-center justify-center p-8 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
          <svg className="animate-spin h-8 w-8 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="mt-4">Loading application...</p>
        </div>
      </div>
    );
  }

  // Recruiter Dashboard component
  const RecruiterDashboard = () => {
    const [candidates, setCandidates] = useState([]);
    const [pipelineCandidates, setPipelineCandidates] = useState([]);
    const [activeTab, setActiveTab] = useState('candidates'); // 'candidates' or 'pipeline'
    const [name, setName] = useState('');
    const [status, setStatus] = useState('Application received and in office interview completed');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    
    // Pipeline specific states
    const [pipelineName, setPipelineName] = useState('');
    const [pipelineCompany, setPipelineCompany] = useState('');
    const [pipelinePosition, setPipelinePosition] = useState('');
    const [pipelineEmail, setPipelineEmail] = useState('');
    const [pipelinePhone, setPipelinePhone] = useState('');
    const [pipelineStage, setPipelineStage] = useState('prospect');
    const [pipelineNotes, setPipelineNotes] = useState('');
    const [pipelineLoading, setPipelineLoading] = useState(false);
    const [pipelineSearchQuery, setPipelineSearchQuery] = useState('');
    const [pipelineSearchTerm, setPipelineSearchTerm] = useState('');

    // Define the timeline stages in order
    const timelineStages = [
      { id: 'Application received and in office interview completed', label: 'Interview Completed', icon: '✅' },
      { id: 'Accurate Matching', label: 'Accurate Matching', icon: '🎯' },
      { id: 'Client Interview Needed', label: 'Client Interview', icon: '�' },
      { id: 'Interview Outcome - Not Selected', label: 'Not Selected', icon: '❌' },
      { id: 'Interview Outcome - Selected', label: 'Selected', icon: '🎯' },
      { id: 'Offer Extended', label: 'Offer', icon: '💼' },
      { id: 'SEE NOTES', label: 'See Notes', icon: '📝' }
    ];

    // Define modern pipeline stages with enhanced metadata
    const pipelineStages = [
      { id: 'prospect', name: 'Prospect', icon: '🔍', color: 'bg-slate-100 text-slate-800 border-slate-300', description: 'Initial prospect identification', priority: 1 },
      { id: 'sourced', name: 'Sourced', icon: '📍', color: 'bg-sky-100 text-sky-800 border-sky-300', description: 'Candidate sourced and qualified', priority: 2 },
      { id: 'contacted', name: 'Contacted', icon: '📞', color: 'bg-blue-100 text-blue-800 border-blue-300', description: 'Initial contact established', priority: 3 },
      { id: 'screening', name: 'Screening', icon: '📋', color: 'bg-indigo-100 text-indigo-800 border-indigo-300', description: 'Phone/video screening completed', priority: 4 },
      { id: 'interview_prep', name: 'Interview Prep', icon: '📚', color: 'bg-purple-100 text-purple-800 border-purple-300', description: 'Preparing for technical interview', priority: 5 },
      { id: 'technical_interview', name: 'Technical Interview', icon: '�', color: 'bg-violet-100 text-violet-800 border-violet-300', description: 'Technical assessment stage', priority: 6 },
      { id: 'cultural_fit', name: 'Cultural Fit', icon: '🤝', color: 'bg-pink-100 text-pink-800 border-pink-300', description: 'Cultural alignment evaluation', priority: 7 },
      { id: 'final_interview', name: 'Final Interview', icon: '👥', color: 'bg-rose-100 text-rose-800 border-rose-300', description: 'Final round with leadership', priority: 8 },
      { id: 'reference_check', name: 'Reference Check', icon: '✔️', color: 'bg-emerald-100 text-emerald-800 border-emerald-300', description: 'Professional references verified', priority: 9 },
      { id: 'offer_pending', name: 'Offer Pending', icon: '�', color: 'bg-amber-100 text-amber-800 border-amber-300', description: 'Offer prepared and pending', priority: 10 },
      { id: 'negotiation', name: 'Negotiation', icon: '💰', color: 'bg-yellow-100 text-yellow-800 border-yellow-300', description: 'Salary and terms negotiation', priority: 11 },
      { id: 'hired', name: 'Hired', icon: '🎉', color: 'bg-green-100 text-green-800 border-green-300', description: 'Successfully onboarded', priority: 12 },
      { id: 'declined', name: 'Declined Offer', icon: '📤', color: 'bg-orange-100 text-orange-800 border-orange-300', description: 'Candidate declined offer', priority: 99 },
      { id: 'not_selected', name: 'Not Selected', icon: '❌', color: 'bg-red-100 text-red-800 border-red-300', description: 'Not selected for position', priority: 99 },
      { id: 'on_hold', name: 'On Hold', icon: '⏸️', color: 'bg-gray-100 text-gray-800 border-gray-300', description: 'Process temporarily paused', priority: 50 }
    ];

    // Timeline Component
    const Timeline = ({ candidateId, currentStatus, onStatusChange }) => {
      const getCurrentStageIndex = () => {
        const index = timelineStages.findIndex(stage => stage.id === currentStatus);
        return index !== -1 ? index : 0;
      };

      const currentStageIndex = getCurrentStageIndex();
      const isRejected = currentStatus === 'Interview Outcome - Not Selected';

      return (
        <div className="w-full py-2">
          <div className="flex items-center justify-between relative">
            {/* Progress line */}
            <div className="absolute top-1/2 left-0 w-full h-0.5 bg-gray-200 dark:bg-gray-600 -translate-y-1/2 z-0"></div>
            <div 
              className={`absolute top-1/2 left-0 h-0.5 -translate-y-1/2 z-0 transition-all duration-300 ${
                isRejected ? 'bg-red-500' : 'bg-green-500'
              }`}
              style={{ 
                width: isRejected ? '100%' : `${(currentStageIndex / (timelineStages.length - 1)) * 100}%` 
              }}
            ></div>
            
            {timelineStages.map((stage, index) => {
              const isActive = index <= currentStageIndex && !isRejected;
              const isCurrent = stage.id === currentStatus;
              
              // Allow both outcome statuses to be clickable after "Client Interview Needed"
              const isOutcomeStage = stage.id === 'Interview Outcome - Not Selected' || stage.id === 'Interview Outcome - Selected';
              const clientInterviewIndex = timelineStages.findIndex(s => s.id === 'Client Interview Needed');
              const canSelectOutcome = currentStageIndex >= clientInterviewIndex && isOutcomeStage;
              
              // Allow progression after "Interview Outcome - Selected" to later stages
              const selectedIndex = timelineStages.findIndex(s => s.id === 'Interview Outcome - Selected');
              const isAfterSelected = currentStatus === 'Interview Outcome - Selected' && index > selectedIndex;
              
              const isClickable = index <= currentStageIndex + 1 || canSelectOutcome || isAfterSelected;
              const isRejectedStage = stage.id === 'Interview Outcome - Not Selected';
              
              return (
                <button
                  key={stage.id}
                  onClick={() => isClickable && onStatusChange(candidateId, stage.id)}
                  disabled={!isClickable}
                  className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 ${
                    isCurrent 
                      ? (isRejectedStage ? 'bg-red-600 text-white ring-4 ring-red-200' : 'bg-blue-600 text-white ring-4 ring-blue-200')
                      : isActive
                      ? 'bg-green-500 text-white hover:bg-green-600'
                      : isRejectedStage && currentStatus === 'Interview Outcome - Not Selected'
                      ? 'bg-red-500 text-white'
                      : isClickable
                      ? 'bg-gray-300 dark:bg-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-400 dark:hover:bg-gray-500'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                  }`}
                  title={`${stage.label}${isClickable ? ' (Click to set)' : ''}`}
                >
                  {stage.icon}
                </button>
              );
            })}
          </div>
          
          {/* Stage labels */}
          <div className="flex items-center justify-between mt-2">
            {timelineStages.map((stage, index) => (
              <div key={`label-${stage.id}`} className="text-xs text-center text-gray-600 dark:text-gray-400 w-8">
                <div className="truncate">{stage.label}</div>
              </div>
            ))}
          </div>
          
          {/* Current status display */}
          <div className="mt-2 text-sm text-center">
            <span className="font-medium text-gray-700 dark:text-gray-300">
              Current: {currentStatus}
            </span>
          </div>
        </div>
      );
    };

    // Fetch and listen for real-time updates to the candidates list
    useEffect(() => {
      if (!db) return;

      const candidatesCollection = collection(db, `artifacts/${__app_id}/public/data/candidates`);
      const q = query(candidatesCollection);

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const candidatesList = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setCandidates(candidatesList);
      }, (error) => {
        console.error("Error fetching candidates:", error);
        setMessage("Failed to load candidates. Please try again.");
      });

      // Cleanup listener on component unmount
      return () => unsubscribe();
    }, [db]);

    // Fetch and listen for real-time updates to the pipeline candidates
    useEffect(() => {
      if (!db) return;

      const pipelineCollection = collection(db, `artifacts/${__app_id}/public/data/pipeline`);
      const q = query(pipelineCollection);

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const pipelineList = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setPipelineCandidates(pipelineList);
      }, (error) => {
        console.error("Error fetching pipeline candidates:", error);
        setMessage("Failed to load pipeline candidates. Please try again.");
      });

      // Cleanup listener on component unmount
      return () => unsubscribe();
    }, [db]);

    // Function to add a new candidate
    const handleAddCandidate = async () => {
      setLoading(true);
      setMessage('');
      try {
        const newJobId = crypto.randomUUID().split('-')[0].toUpperCase(); // Create a short, unique ID
        const docRef = await addDoc(collection(db, `artifacts/${__app_id}/public/data/candidates`), {
          name,
          jobId: newJobId,
          status,
          notes: '', // Initialize empty notes
          resumeURL: null, // Initialize empty resume
          resumeFileName: null,
          lastUpdated: new Date().toISOString()
        });
        setMessage(`Candidate '${name}' added with Job ID: ${newJobId}`);
        setName('');
        setStatus('Application Received');
      } catch (e) {
        console.error("Error adding document: ", e);
        setMessage("Error adding candidate. Please check the console for details.");
      } finally {
        setLoading(false);
      }
    };

    // Function to update a candidate's status
    const handleUpdateStatus = async (id, newStatus) => {
      setMessage('');
      try {
        await setDoc(doc(db, `artifacts/${__app_id}/public/data/candidates`, id), {
          status: newStatus,
          lastUpdated: new Date().toISOString()
        }, { merge: true });
        setMessage('Status updated successfully!');
      } catch (e) {
        console.error("Error updating document: ", e);
        setMessage("Error updating status. Please try again.");
      }
    };

    // Function to update candidate notes
    const handleUpdateNotes = async (id, notes) => {
      try {
        await setDoc(doc(db, `artifacts/${__app_id}/public/data/candidates`, id), {
          notes: notes,
          lastUpdated: new Date().toISOString()
        }, { merge: true });
        setMessage('Notes updated successfully!');
      } catch (e) {
        console.error("Error updating notes: ", e);
        setMessage("Error updating notes. Please try again.");
      }
    };

    // Function to delete a candidate
    const handleDeleteCandidate = async (id) => {
      console.log('Delete button clicked for candidate ID:', id);
      
      if (!window.confirm('Are you sure you want to delete this candidate? This action cannot be undone.')) {
        return;
      }
      
      setMessage('');
      try {
        console.log('Starting deletion process...');
        
        // Find the candidate to get their data for cleanup
        const candidateToDelete = candidates.find(candidate => candidate.id === id);
        console.log('Candidate to delete:', candidateToDelete);
        
        // Delete resume file from storage if it exists
        if (candidateToDelete?.resumeURL && storage) {
          try {
            const resumeRef = ref(storage, `resumes/${candidateToDelete.resumeFileName || candidateToDelete.id}`);
            console.log('Deleting resume file from storage...');
            await deleteObject(resumeRef);
          } catch (storageError) {
            console.warn("Resume file not found or already deleted:", storageError);
            // Continue with document deletion even if file deletion fails
          }
        }
        
        // Delete the candidate document from Firestore
        const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        const docPath = `artifacts/${appId}/public/data/candidates`;
        console.log('Deleting document from path:', docPath, 'with ID:', id);
        
        await deleteDoc(doc(db, docPath, id));
        console.log('Document deleted successfully');
        setMessage('Candidate deleted successfully!');
      } catch (e) {
        console.error("Error deleting candidate: ", e);
        setMessage("Error deleting candidate. Please try again.");
      }
    };

    // Function to confirm interview time
    const handleConfirmInterviewTime = async (candidateId, confirmedTime) => {
      setMessage('');
      try {
        const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        const docPath = `artifacts/${appId}/public/data/candidates`;
        
        await updateDoc(doc(db, docPath, candidateId), {
          confirmedInterviewTime: confirmedTime,
          interviewConfirmed: true,
          interviewConfirmationDate: new Date().toISOString(),
          candidateNotification: {
            type: 'interview_confirmed',
            message: `Your interview has been scheduled for ${new Date(confirmedTime.date).toLocaleDateString()} at ${convertTo12Hour(confirmedTime.time)}`,
            timestamp: new Date().toISOString(),
            read: false
          },
          lastUpdated: new Date().toISOString()
        });
        
        setMessage('Interview time confirmed successfully! Candidate has been notified.');
        
      } catch (e) {
        console.error("Error confirming interview time: ", e);
        setMessage("Error confirming interview time. Please try again.");
      }
    };

    // Pipeline Management Functions
    const handleAddPipelineCandidate = async () => {
      if (!pipelineName.trim()) return;
      
      setPipelineLoading(true);
      setMessage('');
      try {
        const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        const docPath = `artifacts/${appId}/public/data/pipeline`;
        
        await addDoc(collection(db, docPath), {
          name: pipelineName,
          company: pipelineCompany,
          position: pipelinePosition,
          email: pipelineEmail,
          phone: pipelinePhone,
          stage: pipelineStage,
          notes: pipelineNotes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        
        // Reset form
        setPipelineName('');
        setPipelineCompany('');
        setPipelinePosition('');
        setPipelineEmail('');
        setPipelinePhone('');
        setPipelineStage('prospect');
        setPipelineNotes('');
        setMessage('Pipeline candidate added successfully!');
        fetchPipelineCandidates();
      } catch (e) {
        console.error("Error adding pipeline candidate: ", e);
        setMessage("Error adding pipeline candidate. Please try again.");
      } finally {
        setPipelineLoading(false);
      }
    };

    const handleUpdatePipelineStage = async (candidateId, newStage) => {
      setMessage('');
      try {
        const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        const docPath = `artifacts/${appId}/public/data/pipeline`;
        
        await updateDoc(doc(db, docPath, candidateId), {
          stage: newStage,
          lastUpdated: new Date().toISOString()
        });
        
        setMessage('Pipeline stage updated successfully!');
      } catch (e) {
        console.error("Error updating pipeline stage: ", e);
        setMessage("Error updating pipeline stage. Please try again.");
      }
    };

    const handleUpdatePipelineNotes = async (candidateId, notes) => {
      try {
        const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        const docPath = `artifacts/${appId}/public/data/pipeline`;
        
        await updateDoc(doc(db, docPath, candidateId), {
          notes: notes,
          lastUpdated: new Date().toISOString()
        });
      } catch (e) {
        console.error("Error updating pipeline notes: ", e);
      }
    };

    const handleDeletePipelineCandidate = async (candidateId) => {
      if (!window.confirm('Are you sure you want to remove this candidate from the pipeline?')) {
        return;
      }
      
      setMessage('');
      try {
        const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        const docPath = `artifacts/${appId}/public/data/pipeline`;
        
        await deleteDoc(doc(db, docPath, candidateId));
        setMessage('Pipeline candidate removed successfully!');
      } catch (e) {
        console.error("Error deleting pipeline candidate: ", e);
        setMessage("Error removing pipeline candidate. Please try again.");
      }
    };

    const handleMoveToMainCandidates = async (pipelineCandidate) => {
      setMessage('');
      try {
        const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        
        // Add to main candidates with a generated job ID
        const jobId = `JOB-${Date.now()}`;
        await addDoc(collection(db, `artifacts/${appId}/public/data/candidates`), {
          name: pipelineCandidate.name,
          jobId: jobId,
          status: 'Application received and in office interview completed',
          notes: `Moved from pipeline: ${pipelineCandidate.company} - ${pipelineCandidate.position}\n\nPrevious notes: ${pipelineCandidate.notes || 'None'}`,
          lastUpdated: new Date().toISOString()
        });
        
        // Remove from pipeline
        await deleteDoc(doc(db, `artifacts/${appId}/public/data/pipeline`, pipelineCandidate.id));
        
        setMessage('Candidate moved to main candidates successfully!');
      } catch (e) {
        console.error("Error moving candidate: ", e);
        setMessage("Error moving candidate. Please try again.");
      }
    };

    // Filter candidates based on search query
    const filteredCandidates = candidates.filter(candidate => 
      candidate.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      candidate.jobId.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Filter pipeline candidates based on search query
    const filteredPipelineCandidates = pipelineCandidates.filter(candidate => 
      candidate.name.toLowerCase().includes(pipelineSearchQuery.toLowerCase()) ||
      (candidate.company && candidate.company.toLowerCase().includes(pipelineSearchQuery.toLowerCase())) ||
      (candidate.position && candidate.position.toLowerCase().includes(pipelineSearchQuery.toLowerCase()))
    );

    return (
      <div className="p-4 md:p-8 bg-gray-50 dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-7xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-6 text-blue-700 dark:text-blue-300">Recruiter Dashboard</h2>
        <div className="mb-6 p-4 border border-gray-200 dark:border-gray-700 rounded-md">
          <p className="text-sm text-center text-gray-500 dark:text-gray-400">
            Current User ID (for debugging): {userId}
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="mb-6">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('candidates')}
                className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                  activeTab === 'candidates'
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                }`}
              >
                📋 Candidate Portal
              </button>
              <button
                onClick={() => setActiveTab('pipeline')}
                className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                  activeTab === 'pipeline'
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                }`}
              >
                🔄 Pipeline Management
              </button>
            </nav>
          </div>
        </div>

        {/* Candidate Portal Tab */}
        {activeTab === 'candidates' && (
          <>
            {/* New Candidate Form */}
            <div className="mb-8 p-6 bg-white dark:bg-gray-700 rounded-lg shadow-md">
          <h3 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-100">Add New Candidate</h3>
          <div className="flex flex-col md:flex-row gap-4">
            <input
              type="text"
              className="flex-grow p-3 rounded-md border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Candidate Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <select
              className="p-3 rounded-md border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="Application received and in office interview completed">Application received and in office interview completed</option>
              <option value="Accurate Matching">Accurate Matching</option>
              <option value="Client Interview Needed">Client Interview Needed</option>
              <option value="Interview Outcome - Not Selected">Interview Outcome - Not Selected</option>
              <option value="Interview Outcome - Selected">Interview Outcome - Selected</option>
              <option value="Offer Extended">Offer Extended</option>
              <option value="SEE NOTES">SEE NOTES</option>
            </select>
            <button
              onClick={handleAddCandidate}
              disabled={loading || !name}
              className="p-3 rounded-md bg-blue-600 text-white font-bold hover:bg-blue-700 disabled:bg-blue-400 transition-colors duration-200"
            >
              {loading ? 'Adding...' : 'Add Candidate'}
            </button>
          </div>
          {message && <p className="mt-4 text-center font-medium text-green-600 dark:text-green-400">{message}</p>}
        </div>

        {/* Search Bar */}
        <div className="mb-4">
          <input
            type="text"
            className="w-full p-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Search by name or Job ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Candidate List */}
        <div className="bg-white dark:bg-gray-700 rounded-lg shadow-md overflow-hidden">
          <h3 className="text-xl font-semibold p-4 border-b border-gray-200 dark:border-gray-600 text-gray-800 dark:text-gray-100">Active Candidates</h3>
          <div className="overflow-x-auto">
            <table className="w-full divide-y divide-gray-200 dark:divide-gray-600">
              <thead className="bg-gray-50 dark:bg-gray-600">
                <tr>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-1/8">Name</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-1/12">Job ID</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-1/12">Resume</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-1/4">Progress Timeline</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-1/6">Interview Times</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-1/4">Notes</th>
                  <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-1/12">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-700 divide-y divide-gray-200 dark:divide-gray-600">
                {filteredCandidates.length > 0 ? (
                  filteredCandidates.map((candidate) => (
                    <tr key={candidate.id} className="hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors duration-200">
                      <td className="px-4 py-4 text-gray-900 dark:text-gray-200">{candidate.name}</td>
                      <td className="px-4 py-4 text-gray-500 dark:text-gray-400 font-mono text-sm">{candidate.jobId}</td>
                      <td className="px-4 py-4 text-sm text-gray-500 dark:text-gray-400">
                        {candidate.resumeURL ? (
                          <a 
                            href={candidate.resumeURL} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 underline"
                          >
                            📄 {candidate.resumeFileName || 'Resume'}
                          </a>
                        ) : (
                          <span className="text-gray-400">No resume</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <Timeline 
                          candidateId={candidate.id}
                          currentStatus={candidate.status}
                          onStatusChange={handleUpdateStatus}
                        />
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-500 dark:text-gray-400">
                        {candidate.status === 'Client Interview Needed' && candidate.interviewConfirmed && candidate.confirmedInterviewTime ? (
                          <div className="p-3 bg-green-50 dark:bg-green-900/30 rounded border border-green-200 dark:border-green-800">
                            <div className="flex items-center space-x-2 mb-2">
                              <span className="text-green-600 dark:text-green-400">✅</span>
                              <div className="text-xs font-medium text-green-800 dark:text-green-200">Interview Confirmed</div>
                            </div>
                            <div className="text-xs text-green-700 dark:text-green-300">
                              <div className="font-medium">
                                {new Date(candidate.confirmedInterviewTime.date).toLocaleDateString()}
                              </div>
                              <div>
                                {convertTo12Hour(candidate.confirmedInterviewTime.time)}
                              </div>
                            </div>
                            <div className="text-xs text-green-600 dark:text-green-400 mt-1">
                              Confirmed: {new Date(candidate.interviewConfirmationDate).toLocaleDateString()}
                            </div>
                          </div>
                        ) : candidate.status === 'Client Interview Needed' && candidate.availableTimes ? (
                          <div className="space-y-2">
                            <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Candidate Available Times:</div>
                            {candidate.availableTimes.map((timeSlot, index) => (
                              timeSlot.date && timeSlot.time && (
                                <div key={index} className="flex items-center space-x-2 p-2 bg-blue-50 dark:bg-blue-900/30 rounded border border-blue-200 dark:border-blue-800">
                                  <span className="text-blue-600 dark:text-blue-400">📅</span>
                                  <div className="flex-1">
                                    <div className="text-xs font-medium text-blue-800 dark:text-blue-200">
                                      {new Date(timeSlot.date).toLocaleDateString()}
                                    </div>
                                    <div className="text-xs text-blue-600 dark:text-blue-400">
                                      {convertTo12Hour(timeSlot.time)}
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => handleConfirmInterviewTime(candidate.id, timeSlot)}
                                    className="btn-override px-2 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 transition-colors focus:bg-green-700 active:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-500"
                                  >
                                    ✓ Confirm
                                  </button>
                                </div>
                              )
                            ))}
                          </div>
                        ) : candidate.status === 'Client Interview Needed' ? (
                          <div className="text-xs text-gray-400 italic">
                            Waiting for candidate to submit available times
                          </div>
                        ) : (
                          <div className="text-xs text-gray-400">-</div>
                        )}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-500 dark:text-gray-400">
                        <textarea
                          className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-gray-200 text-sm resize-both min-h-[120px] focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          rows="5"
                          placeholder="Add notes for candidate..."
                          defaultValue={candidate.notes || ''}
                          onBlur={(e) => handleUpdateNotes(candidate.id, e.target.value)}
                        />
                      </td>
                      <td className="px-4 py-4 text-sm font-medium">
                        <button
                          onClick={() => handleDeleteCandidate(candidate.id)}
                          className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-xs font-medium transition-colors duration-200"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="px-6 py-4 text-center text-gray-500 dark:text-gray-400 italic">No candidates found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
          </>
        )}

        {/* Pipeline Management Tab */}
        {activeTab === 'pipeline' && (
          <div className="space-y-8">
            {/* Pipeline Statistics Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-xl text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-100 text-sm font-medium">Total Prospects</p>
                    <p className="text-3xl font-bold">{pipelineCandidates.length}</p>
                  </div>
                  <div className="p-3 bg-blue-400 bg-opacity-30 rounded-lg">
                    <span className="text-2xl">👥</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-green-500 to-green-600 p-6 rounded-xl text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-100 text-sm font-medium">Active Interviews</p>
                    <p className="text-3xl font-bold">{pipelineCandidates.filter(c => ['technical_interview', 'cultural_fit', 'final_interview'].includes(c.stage)).length}</p>
                  </div>
                  <div className="p-3 bg-green-400 bg-opacity-30 rounded-lg">
                    <span className="text-2xl">💼</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-6 rounded-xl text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-purple-100 text-sm font-medium">Offers Out</p>
                    <p className="text-3xl font-bold">{pipelineCandidates.filter(c => ['offer_pending', 'negotiation'].includes(c.stage)).length}</p>
                  </div>
                  <div className="p-3 bg-purple-400 bg-opacity-30 rounded-lg">
                    <span className="text-2xl">📄</span>
                  </div>
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-amber-500 to-amber-600 p-6 rounded-xl text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-amber-100 text-sm font-medium">Hired This Month</p>
                    <p className="text-3xl font-bold">{pipelineCandidates.filter(c => c.stage === 'hired').length}</p>
                  </div>
                  <div className="p-3 bg-amber-400 bg-opacity-30 rounded-lg">
                    <span className="text-2xl">🎉</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Add Candidate Card */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-100 dark:border-gray-700">
              <div className="flex items-center mb-6">
                <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-xl mr-4">
                  <span className="text-2xl">➕</span>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Add New Prospect</h3>
                  <p className="text-gray-600 dark:text-gray-400">Start tracking a new candidate in your pipeline</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Candidate Name *</label>
                  <input
                    type="text"
                    placeholder="Enter full name"
                    value={pipelineName}
                    onChange={(e) => setPipelineName(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Target Company</label>
                  <input
                    type="text"
                    placeholder="Company name"
                    value={pipelineCompany}
                    onChange={(e) => setPipelineCompany(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Position Title</label>
                  <input
                    type="text"
                    placeholder="Job title"
                    value={pipelinePosition}
                    onChange={(e) => setPipelinePosition(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Email Address</label>
                  <input
                    type="email"
                    placeholder="email@example.com"
                    value={pipelineEmail}
                    onChange={(e) => setPipelineEmail(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Phone Number</label>
                  <input
                    type="tel"
                    placeholder="+1 (555) 123-4567"
                    value={pipelinePhone}
                    onChange={(e) => setPipelinePhone(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Initial Stage</label>
                  <select
                    value={pipelineStage}
                    onChange={(e) => setPipelineStage(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    {pipelineStages.filter(stage => stage.priority < 50).map((stage) => (
                      <option key={stage.id} value={stage.id}>
                        {stage.icon} {stage.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              
              <div className="mt-6 space-y-2">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Initial Notes</label>
                <textarea
                  placeholder="Add any relevant notes about this candidate..."
                  value={pipelineNotes}
                  onChange={(e) => setPipelineNotes(e.target.value)}
                  rows="3"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                />
              </div>
              
              <div className="mt-8 flex justify-end">
                <button
                  onClick={handleAddPipelineCandidate}
                  disabled={!pipelineName.trim()}
                  className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold rounded-xl hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
                >
                  <span className="flex items-center">
                    <span className="mr-2">➕</span>
                    Add to Pipeline
                  </span>
                </button>
              </div>
            </div>

            {/* Pipeline Overview */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700">
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Pipeline Overview</h3>
                    <p className="text-gray-600 dark:text-gray-400">Track and manage your candidate pipeline</p>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Search candidates..."
                        value={pipelineSearchTerm}
                        onChange={(e) => setPipelineSearchTerm(e.target.value)}
                        className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      />
                      <span className="absolute left-3 top-2.5 text-gray-400">🔍</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Modern Candidate Cards Grid */}
              <div className="p-6">
                {filteredPipelineCandidates.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="mx-auto w-24 h-24 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
                      <span className="text-4xl">👥</span>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No candidates found</h3>
                    <p className="text-gray-500 dark:text-gray-400">
                      {pipelineSearchTerm ? 'Try adjusting your search criteria' : 'Add your first candidate to get started'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                    {filteredPipelineCandidates.map((candidate) => {
                      const currentStage = pipelineStages.find(stage => stage.id === candidate.stage) || pipelineStages[0];
                      const progressPercentage = (currentStage.priority / 12) * 100;
                      
                      return (
                        <div key={candidate.id} className="bg-white dark:bg-gray-700 rounded-xl shadow-lg hover:shadow-xl transition-all border border-gray-200 dark:border-gray-600 overflow-hidden">
                          {/* Card Header */}
                          <div className="p-6 pb-4">
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex-1">
                                <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                                  {candidate.name}
                                </h4>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                  {candidate.position} at {candidate.company}
                                </p>
                              </div>
                              <div className="flex items-center space-x-2">
                                <button
                                  onClick={() => handleMoveToMainCandidates(candidate)}
                                  className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-all"
                                  title="Move to Main Candidates"
                                >
                                  <span className="text-lg">📤</span>
                                </button>
                                <button
                                  onClick={() => handleDeletePipelineCandidate(candidate.id)}
                                  className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
                                  title="Delete Candidate"
                                >
                                  <span className="text-lg">🗑️</span>
                                </button>
                              </div>
                            </div>
                            
                            {/* Contact Info */}
                            <div className="space-y-1 mb-4">
                              {candidate.email && (
                                <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                                  <span className="mr-2">📧</span>
                                  <a href={`mailto:${candidate.email}`} className="hover:text-blue-600 transition-colors">
                                    {candidate.email}
                                  </a>
                                </div>
                              )}
                              {candidate.phone && (
                                <div className="flex items-center text-sm text-gray-600 dark:text-gray-400">
                                  <span className="mr-2">📞</span>
                                  <a href={`tel:${candidate.phone}`} className="hover:text-blue-600 transition-colors">
                                    {candidate.phone}
                                  </a>
                                </div>
                              )}
                            </div>
                          </div>
                          
                          {/* Progress Bar */}
                          <div className="px-6 pb-4">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Progress</span>
                              <span className="text-sm text-gray-500 dark:text-gray-400">{Math.round(progressPercentage)}%</span>
                            </div>
                            <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                              <div 
                                className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${progressPercentage}%` }}
                              ></div>
                            </div>
                          </div>
                          
                          {/* Current Stage */}
                          <div className="px-6 pb-4">
                            <select
                              value={candidate.stage}
                              onChange={(e) => handleUpdatePipelineStage(candidate.id, e.target.value)}
                              className={`w-full px-3 py-2 text-sm font-medium rounded-lg border-2 transition-all ${currentStage.color} focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                            >
                              {pipelineStages.map((stage) => (
                                <option key={stage.id} value={stage.id}>
                                  {stage.icon} {stage.name}
                                </option>
                              ))}
                            </select>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 ml-1">
                              {currentStage.description}
                            </p>
                          </div>
                          
                          {/* Notes Preview */}
                          {candidate.notes && (
                            <div className="px-6 pb-4">
                              <div className="bg-gray-50 dark:bg-gray-600 rounded-lg p-3">
                                <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-3">
                                  {candidate.notes}
                                </p>
                              </div>
                            </div>
                          )}
                          
                          {/* Card Footer */}
                          <div className="bg-gray-50 dark:bg-gray-600 px-6 py-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                Added {candidate.createdAt ? new Date(candidate.createdAt.seconds * 1000).toLocaleDateString() : 'Recently'}
                              </span>
                              <div className="flex items-center space-x-2">
                                <span className="text-lg">{currentStage.icon}</span>
                                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                                  {currentStage.name}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Candidate View component
  const CandidateView = () => {
    const [jobId, setJobId] = useState('');
    const [candidateData, setCandidateData] = useState(null);
    const [statusMessage, setStatusMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    const [submittingTimes, setSubmittingTimes] = useState(false);
    const [availableTimes, setAvailableTimes] = useState([
      { date: '', time: '' },
      { date: '', time: '' },
      { date: '', time: '' }
    ]);

    // Employment Application States
    const [showEmploymentForm, setShowEmploymentForm] = useState(false);
    const [employmentData, setEmploymentData] = useState({
      personalInfo: {
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        state: '',
        zipCode: '',
        dateOfBirth: '',
        ssn: ''
      },
      employment: {
        availableStartDate: '',
        desiredSalary: '',
        workAuthorization: '',
        workSchedulePreference: '',
        previousEmployer: '',
        previousPosition: '',
        previousSalary: '',
        reasonForLeaving: ''
      },
      education: {
        highestEducation: '',
        schoolName: '',
        graduationDate: '',
        degree: '',
        gpa: ''
      },
      references: [
        { name: '', company: '', position: '', phone: '', email: '', relationship: '' },
        { name: '', company: '', position: '', phone: '', email: '', relationship: '' },
        { name: '', company: '', position: '', phone: '', email: '', relationship: '' }
      ]
    });
    const [submittingApplication, setSubmittingApplication] = useState(false);

    // Tax Documents States
    const [showTaxDocuments, setShowTaxDocuments] = useState(false);
    const [taxDocuments, setTaxDocuments] = useState({
      w4Form: { completed: false, data: null },
      i9Form: { completed: false, data: null },
      directDeposit: { completed: false, data: null },
      emergencyContact: { completed: false, data: null }
    });
    const [currentTaxForm, setCurrentTaxForm] = useState(null);
    const [taxFormData, setTaxFormData] = useState({});
    const [submittingTaxForm, setSubmittingTaxForm] = useState(false);

    // Define the timeline stages in order (same as recruiter view)
    const timelineStages = [
      { id: 'Application received and in office interview completed', label: 'Interview Completed', icon: '✅', description: 'Interview completed successfully' },
      { id: 'Accurate Matching', label: 'Accurate Matching', icon: '🎯', description: 'Finding the perfect job match' },
      { id: 'Client Interview Needed', label: 'Client Interview', icon: '👥', description: 'Client interview required' },
      { id: 'Interview Outcome - Not Selected', label: 'Not Selected', icon: '❌', description: 'Interview outcome decided' },
      { id: 'Interview Outcome - Selected', label: 'Selected', icon: '🎯', description: 'Interview outcome decided' },
      { id: 'Offer Extended', label: 'Offer', icon: '💼', description: 'Job offer extended' },
      { id: 'SEE NOTES', label: 'See Notes', icon: '📝', description: 'Check message from recruiter' }
    ];

    // Function to mark notification as read
    const markNotificationAsRead = async () => {
      if (!candidateData || !candidateData.candidateNotification) return;
      
      try {
        const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        await updateDoc(doc(db, `artifacts/${appId}/public/data/candidates`, candidateData.id), {
          'candidateNotification.read': true,
          lastUpdated: new Date().toISOString()
        });
        
        // Update local state
        setCandidateData(prev => ({
          ...prev,
          candidateNotification: {
            ...prev.candidateNotification,
            read: true
          }
        }));
      } catch (e) {
        console.error("Error marking notification as read: ", e);
      }
    };

    // Employment Application Functions
    const handleEmploymentDataChange = (section, field, value, index = null) => {
      setEmploymentData(prev => {
        if (section === 'references' && index !== null) {
          const newReferences = [...prev.references];
          newReferences[index][field] = value;
          return { ...prev, references: newReferences };
        } else {
          return {
            ...prev,
            [section]: {
              ...prev[section],
              [field]: value
            }
          };
        }
      });
    };

    const submitEmploymentApplication = async () => {
      if (!candidateData) return;
      
      setSubmittingApplication(true);
      try {
        const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        await updateDoc(doc(db, `artifacts/${appId}/public/data/candidates`, candidateData.id), {
          employmentApplication: {
            ...employmentData,
            submittedAt: new Date().toISOString(),
            completed: true
          },
          lastUpdated: new Date().toISOString()
        });
        
        setCandidateData(prev => ({
          ...prev,
          employmentApplication: {
            ...employmentData,
            submittedAt: new Date().toISOString(),
            completed: true
          }
        }));
        
        setShowEmploymentForm(false);
        setStatusMessage('Employment application submitted successfully!');
      } catch (e) {
        console.error("Error submitting employment application: ", e);
        alert('Error submitting employment application. Please try again.');
      } finally {
        setSubmittingApplication(false);
      }
    };

    // Tax Documents Functions
    const openTaxForm = async (formType) => {
      setCurrentTaxForm(formType);
      const existingData = candidateData?.taxDocuments?.[formType]?.data || {};
      setTaxFormData(existingData);
      
      // Check for previously submitted documentation
      if (candidateData?.jobId) {
        await checkForPreviousDocuments(candidateData.jobId, formType);
      }
    };

    const handleTaxFormDataChange = (field, value) => {
      setTaxFormData(prev => ({
        ...prev,
        [field]: value
      }));
    };

    // Function to check for previously submitted documentation
    const checkForPreviousDocuments = async (candidateId, formType) => {
      try {
        // This would typically query your database for existing documents
        // For now, I'll simulate this with mock data
        const mockPreviousData = {
          w4Form: {
            previouslySubmitted: true, // Set to true to test
            submissionDate: '2024-12-15',
            previousDocuments: [
              {
                name: 'W4_Form_2024.pdf',
                url: '/forms/previous-w4.pdf',
                uploadDate: '2024-12-15',
                size: '156KB'
              }
            ]
          },
          i9Form: {
            previouslySubmitted: false, // Set to true to test
            submissionDate: '2024-12-10',
            previousDocuments: [
              {
                name: 'I9_Employment_Verification.pdf',
                url: '/forms/previous-i9.pdf',
                uploadDate: '2024-12-10',
                size: '203KB'
              }
            ]
          }
        };

        const formData = mockPreviousData[formType];
        if (formData?.previouslySubmitted) {
          // Update tax form data with previous submission info
          setTaxFormData(prev => ({
            ...prev,
            previouslySubmitted: true,
            submissionDate: formData.submissionDate,
            previousDocuments: formData.previousDocuments
          }));
        }
      } catch (error) {
        console.error('Error checking for previous documents:', error);
      }
    };

    const submitTaxForm = async () => {
      if (!candidateData || !currentTaxForm) return;
      
      setSubmittingTaxForm(true);
      try {
        const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        let formDataToSave = { ...taxFormData };
        
        // Handle file upload for I-9 and W-4 forms
        if ((currentTaxForm === 'i9Form' || currentTaxForm === 'w4Form') && taxFormData.uploadedFile) {
          try {
            // Create a reference to the file in Firebase Storage
            const fileName = `${currentTaxForm}_${candidateData.jobId}_${Date.now()}_${taxFormData.uploadedFile.name}`;
            const storageRef = ref(storage, `tax-documents/${fileName}`);
            
            // Upload the file
            const snapshot = await uploadBytes(storageRef, taxFormData.uploadedFile);
            const downloadURL = await getDownloadURL(snapshot.ref);
            
            // Update form data with file URL instead of file object
            formDataToSave = {
              ...taxFormData,
              uploadedFileURL: downloadURL,
              originalFileName: taxFormData.uploadedFile.name,
              uploadedFile: null // Remove file object before saving to Firestore
            };
          } catch (uploadError) {
            console.error(`Error uploading ${currentTaxForm} file:`, uploadError);
            alert('Error uploading file. Please try again.');
            setSubmittingTaxForm(false);
            return;
          }
        }
        
        const updatedTaxDocuments = {
          ...(candidateData.taxDocuments || {}),
          [currentTaxForm]: {
            completed: true,
            data: formDataToSave,
            submittedAt: new Date().toISOString()
          }
        };
        
        await updateDoc(doc(db, `artifacts/${appId}/public/data/candidates`, candidateData.id), {
          taxDocuments: updatedTaxDocuments,
          lastUpdated: new Date().toISOString()
        });
        
        setCandidateData(prev => ({
          ...prev,
          taxDocuments: updatedTaxDocuments
        }));
        
        setCurrentTaxForm(null);
        setTaxFormData({});
        setStatusMessage(`${getTaxFormTitle(currentTaxForm)} completed successfully!`);
      } catch (e) {
        console.error("Error submitting tax form: ", e);
        alert('Error submitting form. Please try again.');
      } finally {
        setSubmittingTaxForm(false);
      }
    };

    const getTaxFormTitle = (formType) => {
      const titles = {
        w4Form: 'W-4 Form (Tax Withholding)',
        i9Form: 'I-9 Form (Employment Eligibility)',
        directDeposit: 'Direct Deposit Setup',
        emergencyContact: 'Emergency Contact Information'
      };
      return titles[formType] || formType;
    };

    const getMissingDocuments = () => {
      if (!candidateData?.taxDocuments) {
        return ['w4Form', 'i9Form', 'directDeposit', 'emergencyContact'];
      }
      
      return ['w4Form', 'i9Form', 'directDeposit', 'emergencyContact'].filter(
        formType => !candidateData.taxDocuments[formType]?.completed
      );
    };

    // Candidate Timeline Component (read-only)
    const CandidateTimeline = ({ currentStatus }) => {
      const getCurrentStageIndex = () => {
        const index = timelineStages.findIndex(stage => stage.id === currentStatus);
        return index !== -1 ? index : 0;
      };

      const currentStageIndex = getCurrentStageIndex();
      const isRejected = currentStatus === 'Interview Outcome - Not Selected';

      return (
        <div className="w-full py-6 mb-6">
          <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-gray-200">Application Progress</h3>
          
          <div className="relative">
            {/* Vertical timeline for mobile, horizontal for desktop */}
            <div className="hidden md:block">
              {/* Desktop horizontal timeline */}
              <div className="flex items-center justify-between relative">
                {/* Progress line */}
                <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-200 dark:bg-gray-600 -translate-y-1/2 z-0 rounded-full"></div>
                <div 
                  className={`absolute top-1/2 left-0 h-1 -translate-y-1/2 z-0 transition-all duration-500 rounded-full ${
                    isRejected ? 'bg-red-500' : 'bg-gradient-to-r from-green-400 to-blue-500'
                  }`}
                  style={{ 
                    width: isRejected ? '100%' : `${(currentStageIndex / (timelineStages.length - 1)) * 100}%` 
                  }}
                ></div>
                
                {timelineStages.map((stage, index) => {
                  const isActive = index <= currentStageIndex && !isRejected;
                  const isCurrent = stage.id === currentStatus;
                  const isRejectedStage = stage.id === 'Interview Outcome - Not Selected';
                  
                  return (
                    <div key={stage.id} className="relative z-10 flex flex-col items-center">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold transition-all duration-300 shadow-lg ${
                          isCurrent 
                            ? (isRejectedStage ? 'bg-red-600 text-white ring-4 ring-red-200 scale-110' : 'bg-blue-600 text-white ring-4 ring-blue-200 scale-110')
                            : isActive
                            ? 'bg-green-500 text-white'
                            : isRejectedStage && currentStatus === 'Interview Outcome - Not Selected'
                            ? 'bg-red-500 text-white'
                            : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400'
                        }`}
                      >
                        {stage.icon}
                      </div>
                      <div className="mt-2 text-xs text-center max-w-20">
                        <div className={`font-medium truncate ${isCurrent ? 'text-blue-600 dark:text-blue-400' : 'text-gray-600 dark:text-gray-400'}`}>
                          {stage.label}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Mobile vertical timeline */}
            <div className="md:hidden space-y-4">
              {timelineStages.map((stage, index) => {
                const isActive = index <= currentStageIndex && !isRejected;
                const isCurrent = stage.id === currentStatus;
                const isRejectedStage = stage.id === 'Interview Outcome - Not Selected';
                
                return (
                  <div key={stage.id} className="flex items-center space-x-4">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all duration-300 ${
                        isCurrent 
                          ? (isRejectedStage ? 'bg-red-600 text-white ring-4 ring-red-200' : 'bg-blue-600 text-white ring-4 ring-blue-200')
                          : isActive
                          ? 'bg-green-500 text-white'
                          : isRejectedStage && currentStatus === 'Interview Outcome - Not Selected'
                          ? 'bg-red-500 text-white'
                          : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400'
                      }`}
                    >
                      {stage.icon}
                    </div>
                    <div className="flex-1">
                      <div className={`font-medium ${isCurrent ? 'text-blue-600 dark:text-blue-400' : 'text-gray-700 dark:text-gray-300'}`}>
                        {stage.label}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {stage.description}
                      </div>
                    </div>
                    {isCurrent && (
                      <div className="text-blue-600 dark:text-blue-400 font-medium text-sm">
                        Current
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    };

    // Mapped messages for each status
    const statusDetails = {
      'Application received and in office interview completed': "Thank you for completing your application and in-office interview! Your resume is now under review by our hiring team, and we will contact you shortly with next steps.",
      'Accurate Matching': "Our recruiters are working diligently to match you with the perfect job opportunity that aligns with your skills, experience, and career goals. We appreciate your patience as we find the best fit for you.",
      'Client Interview Needed': "Great news! We've found a potential match for you. The next step is an interview with our client company. Please select 3 dates and times when you would be available for the client interview below.",
      'Interview Outcome - Not Selected': "Thank you for your time and interest. Unfortunately, you were not selected for this position after your client interview. We encourage you to apply for future opportunities.",
      'Interview Outcome - Selected': "Congratulations! You have been selected by the client after your interview. We will be moving forward with the next steps in the hiring process.",
      'Offer Extended': "Congratulations! We are thrilled to extend a job offer to you. Please check your email for the offer details.",
      'Hired': "Welcome to the team! We are excited to have you join us."
    };

    // Function to check the candidate's status
    const handleCheckStatus = async () => {
      setLoading(true);
      setStatusMessage('');
      setCandidateData(null);
      try {
        const candidatesCollection = collection(db, `artifacts/${__app_id}/public/data/candidates`);
        const q = query(candidatesCollection, where("jobId", "==", jobId.toUpperCase()));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
          setStatusMessage("Invalid Job ID. Please check the ID and try again.");
          setCandidateData(null);
        } else {
          querySnapshot.forEach(doc => {
            const data = { id: doc.id, ...doc.data() };
            setCandidateData(data);
            
            // Load existing employment application data if available
            if (data.employmentApplication) {
              setEmploymentData({
                ...employmentData,
                ...data.employmentApplication
              });
            }
          });
          setStatusMessage("Status found!");
        }
      } catch (e) {
        console.error("Error fetching status:", e);
        setStatusMessage("An error occurred. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    // Function to handle available times update
    const handleAvailableTimeChange = (index, field, value) => {
      const newTimes = [...availableTimes];
      newTimes[index][field] = value;
      setAvailableTimes(newTimes);
    };

    // Function to submit available times
    const handleSubmitAvailableTimes = async () => {
      // Validate that all times are filled
      const validTimes = availableTimes.filter(time => time.date && time.time);
      if (validTimes.length === 0) {
        alert('Please select at least one date and time option.');
        return;
      }

      setSubmittingTimes(true);
      try {
        const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        
        await setDoc(doc(db, `artifacts/${appId}/public/data/candidates`, candidateData.id), {
          availableTimes: validTimes,
          lastUpdated: new Date().toISOString()
        }, { merge: true });
        
        setStatusMessage('Available times submitted successfully! We will confirm your interview schedule soon.');
        
        // Reset the form
        setAvailableTimes([
          { date: '', time: '' },
          { date: '', time: '' },
          { date: '', time: '' }
        ]);
      } catch (e) {
        console.error("Error submitting available times: ", e);
        alert('Error submitting available times. Please try again.');
      } finally {
        setSubmittingTimes(false);
      }
    };

    // Function to handle file selection
    const handleFileSelect = (event) => {
      const file = event.target.files[0];
      if (file) {
        // Check file type
        const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        if (!allowedTypes.includes(file.type)) {
          alert('Please select a PDF, DOC, or DOCX file.');
          return;
        }
        
        // Check file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
          alert('File size must be less than 5MB.');
          return;
        }
        
        setSelectedFile(file);
      }
    };

    // Function to upload resume
    const handleResumeUpload = async () => {
      if (!selectedFile || !candidateData || !storage) {
        console.error('Missing requirements:', { selectedFile, candidateData, storage });
        setStatusMessage("Unable to upload. Please try again.");
        return;
      }
      
      setUploading(true);
      try {
        // Create a reference to the file in Firebase Storage
        const fileName = `${candidateData.jobId}_${Date.now()}_${selectedFile.name}`;
        const storageRef = ref(storage, `resumes/${fileName}`);
        
        console.log('Uploading file:', fileName);
        
        // Upload the file
        const snapshot = await uploadBytes(storageRef, selectedFile);
        const downloadURL = await getDownloadURL(snapshot.ref);
        
        console.log('File uploaded successfully:', downloadURL);
        
        // Update the candidate record with resume URL
        await setDoc(doc(db, `artifacts/${__app_id}/public/data/candidates`, candidateData.id), {
          resumeURL: downloadURL,
          resumeFileName: selectedFile.name,
          lastUpdated: new Date().toISOString()
        }, { merge: true });
        
        // Update local state
        setCandidateData(prev => ({
          ...prev,
          resumeURL: downloadURL,
          resumeFileName: selectedFile.name
        }));
        
        setSelectedFile(null);
        setStatusMessage("Resume uploaded successfully!");
        
        // Reset file input
        const fileInput = document.getElementById('resume-upload');
        if (fileInput) fileInput.value = '';
        
      } catch (error) {
        console.error("Error uploading resume:", error);
        setStatusMessage(`Upload failed: ${error.message}. Please try again.`);
      } finally {
        setUploading(false);
      }
    };

    // Employment Application Modal Component
    const EmploymentApplicationModal = () => (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b border-gray-200 dark:border-gray-600">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">Employment Application</h2>
              <button
                onClick={() => setShowEmploymentForm(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                ✕
              </button>
            </div>
          </div>
          
          <div className="p-6 space-y-6">
            {/* Personal Information */}
            <div>
              <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-gray-200">Personal Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="First Name *"
                  value={employmentData.personalInfo.firstName}
                  onChange={(e) => handleEmploymentDataChange('personalInfo', 'firstName', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <input
                  type="text"
                  placeholder="Last Name *"
                  value={employmentData.personalInfo.lastName}
                  onChange={(e) => handleEmploymentDataChange('personalInfo', 'lastName', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <input
                  type="email"
                  placeholder="Email Address *"
                  value={employmentData.personalInfo.email}
                  onChange={(e) => handleEmploymentDataChange('personalInfo', 'email', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <input
                  type="tel"
                  placeholder="Phone Number *"
                  value={employmentData.personalInfo.phone}
                  onChange={(e) => handleEmploymentDataChange('personalInfo', 'phone', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <input
                  type="text"
                  placeholder="Street Address *"
                  value={employmentData.personalInfo.address}
                  onChange={(e) => handleEmploymentDataChange('personalInfo', 'address', e.target.value)}
                  className="md:col-span-2 p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <input
                  type="text"
                  placeholder="City *"
                  value={employmentData.personalInfo.city}
                  onChange={(e) => handleEmploymentDataChange('personalInfo', 'city', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <input
                  type="text"
                  placeholder="State *"
                  value={employmentData.personalInfo.state}
                  onChange={(e) => handleEmploymentDataChange('personalInfo', 'state', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <input
                  type="text"
                  placeholder="ZIP Code *"
                  value={employmentData.personalInfo.zipCode}
                  onChange={(e) => handleEmploymentDataChange('personalInfo', 'zipCode', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <input
                  type="date"
                  placeholder="Date of Birth *"
                  value={employmentData.personalInfo.dateOfBirth}
                  onChange={(e) => handleEmploymentDataChange('personalInfo', 'dateOfBirth', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
              </div>
            </div>

            {/* Employment Information */}
            <div>
              <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-gray-200">Employment Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="date"
                  placeholder="Available Start Date *"
                  value={employmentData.employment.availableStartDate}
                  onChange={(e) => handleEmploymentDataChange('employment', 'availableStartDate', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <input
                  type="text"
                  placeholder="Desired Salary"
                  value={employmentData.employment.desiredSalary}
                  onChange={(e) => handleEmploymentDataChange('employment', 'desiredSalary', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <select
                  value={employmentData.employment.workAuthorization}
                  onChange={(e) => handleEmploymentDataChange('employment', 'workAuthorization', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                >
                  <option value="">Work Authorization Status *</option>
                  <option value="citizen">US Citizen</option>
                  <option value="permanent_resident">Permanent Resident</option>
                  <option value="work_visa">Work Visa</option>
                  <option value="requires_sponsorship">Requires Sponsorship</option>
                </select>
                <select
                  value={employmentData.employment.workSchedulePreference}
                  onChange={(e) => handleEmploymentDataChange('employment', 'workSchedulePreference', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                >
                  <option value="">Preferred Work Schedule</option>
                  <option value="full_time">Full Time</option>
                  <option value="part_time">Part Time</option>
                  <option value="contract">Contract</option>
                  <option value="temporary">Temporary</option>
                </select>
              </div>
            </div>

            {/* Previous Employment */}
            <div>
              <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-gray-200">Previous Employment</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Previous Employer"
                  value={employmentData.employment.previousEmployer}
                  onChange={(e) => handleEmploymentDataChange('employment', 'previousEmployer', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <input
                  type="text"
                  placeholder="Previous Position"
                  value={employmentData.employment.previousPosition}
                  onChange={(e) => handleEmploymentDataChange('employment', 'previousPosition', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <input
                  type="text"
                  placeholder="Previous Salary"
                  value={employmentData.employment.previousSalary}
                  onChange={(e) => handleEmploymentDataChange('employment', 'previousSalary', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <textarea
                  placeholder="Reason for Leaving"
                  value={employmentData.employment.reasonForLeaving}
                  onChange={(e) => handleEmploymentDataChange('employment', 'reasonForLeaving', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                  rows="3"
                />
              </div>
            </div>

            {/* Education */}
            <div>
              <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-gray-200">Education</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <select
                  value={employmentData.education.highestEducation}
                  onChange={(e) => handleEmploymentDataChange('education', 'highestEducation', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                >
                  <option value="">Highest Education Level</option>
                  <option value="high_school">High School</option>
                  <option value="associate">Associate Degree</option>
                  <option value="bachelor">Bachelor's Degree</option>
                  <option value="master">Master's Degree</option>
                  <option value="doctorate">Doctorate</option>
                  <option value="other">Other</option>
                </select>
                <input
                  type="text"
                  placeholder="School/University Name"
                  value={employmentData.education.schoolName}
                  onChange={(e) => handleEmploymentDataChange('education', 'schoolName', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <input
                  type="date"
                  placeholder="Graduation Date"
                  value={employmentData.education.graduationDate}
                  onChange={(e) => handleEmploymentDataChange('education', 'graduationDate', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
                <input
                  type="text"
                  placeholder="Degree/Field of Study"
                  value={employmentData.education.degree}
                  onChange={(e) => handleEmploymentDataChange('education', 'degree', e.target.value)}
                  className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                />
              </div>
            </div>

            {/* References */}
            <div>
              <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-gray-200">Professional References</h3>
              {employmentData.references.map((reference, index) => (
                <div key={index} className="mb-6 p-4 border border-gray-200 dark:border-gray-600 rounded-lg">
                  <h4 className="font-medium mb-3 text-gray-700 dark:text-gray-300">Reference {index + 1}</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={reference.name}
                      onChange={(e) => handleEmploymentDataChange('references', 'name', e.target.value, index)}
                      className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                    />
                    <input
                      type="text"
                      placeholder="Company"
                      value={reference.company}
                      onChange={(e) => handleEmploymentDataChange('references', 'company', e.target.value, index)}
                      className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                    />
                    <input
                      type="text"
                      placeholder="Position/Title"
                      value={reference.position}
                      onChange={(e) => handleEmploymentDataChange('references', 'position', e.target.value, index)}
                      className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                    />
                    <input
                      type="tel"
                      placeholder="Phone Number"
                      value={reference.phone}
                      onChange={(e) => handleEmploymentDataChange('references', 'phone', e.target.value, index)}
                      className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                    />
                    <input
                      type="email"
                      placeholder="Email Address"
                      value={reference.email}
                      onChange={(e) => handleEmploymentDataChange('references', 'email', e.target.value, index)}
                      className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                    />
                    <input
                      type="text"
                      placeholder="Relationship (Supervisor, Colleague, etc.)"
                      value={reference.relationship}
                      onChange={(e) => handleEmploymentDataChange('references', 'relationship', e.target.value, index)}
                      className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 border-t border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700">
            <div className="flex justify-end space-x-4">
              <button
                onClick={() => setShowEmploymentForm(false)}
                className="btn-override px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Cancel
              </button>
              <button
                onClick={submitEmploymentApplication}
                disabled={submittingApplication}
                className="btn-override px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {submittingApplication ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );

    // Tax Form Modal Component
    const TaxFormModal = () => {
      if (!currentTaxForm) return null;

      // Check if documentation was previously submitted
      const isPreviouslySubmitted = taxFormData.previouslySubmitted || false;
      const submissionDate = taxFormData.submissionDate || null;
      const previousDocuments = taxFormData.previousDocuments || [];

      const renderFormFields = () => {
        switch (currentTaxForm) {
          case 'w4Form':
            return <W4Form taxFormData={taxFormData} handleTaxFormDataChange={handleTaxFormDataChange} />;
            return (
              <div className="space-y-6">
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="flex items-start space-x-3">
                    <span className="text-blue-600 dark:text-blue-400 text-xl">📋</span>
                    <div>
                      <h4 className="font-medium text-blue-800 dark:text-blue-200 mb-2">
                        Complete the Official W-4 Form
                      </h4>
                      <p className="text-sm text-blue-700 dark:text-blue-300 mb-3">
                        Please download the fillable W-4 form, complete it using a PDF reader (like Adobe Acrobat), and upload the completed form.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <a
                          href="/forms/w4.pdf"
                          download="W4-Form.pdf"
                          className="inline-flex items-center btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          📥 Download W-4 Form
                        </a>
                        <button
                          onClick={() => window.open('/forms/w4.pdf', '_blank')}
                          className="inline-flex items-center btn-override px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium focus:bg-green-700 active:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-500"
                        >
                          �️ View/Fill Online
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Embedded PDF Viewer */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-800 dark:text-gray-200">Fill Out Form Online</h4>
                  <div className="border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
                    <iframe
                      src="/forms/w4.pdf#toolbar=1&navpanes=0"
                      width="100%"
                      height="600"
                      className="w-full"
                      title="W-4 Form"
                    />
                  </div>
                  <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                    <p className="text-sm text-yellow-700 dark:text-yellow-300">
                      <strong>Note:</strong> If the form above is not fillable in your browser, please download the PDF and fill it out using Adobe Acrobat Reader or another PDF editor, then upload the completed form below.
                    </p>
                  </div>
                </div>

                {/* File Upload Section */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-800 dark:text-gray-200">Upload Completed Form</h4>
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          // Validate file size (10MB limit)
                          if (file.size > 10 * 1024 * 1024) {
                            alert('File size must be less than 10MB.');
                            e.target.value = '';
                            return;
                          }
                          // Store file info in form data
                          handleTaxFormDataChange('uploadedFile', file);
                          handleTaxFormDataChange('fileName', file.name);
                          handleTaxFormDataChange('fileSize', file.size);
                        }
                      }}
                      className="hidden"
                      id="w4-upload"
                    />
                    <label htmlFor="w4-upload" className="cursor-pointer">
                      <div className="space-y-2">
                        <div className="mx-auto w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                          <span className="text-2xl">📁</span>
                        </div>
                        <div>
                          <p className="text-gray-600 dark:text-gray-400">
                            Click to upload your completed W-4 form
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-500">
                            PDF, JPG, or PNG files up to 10MB
                          </p>
                        </div>
                      </div>
                    </label>
                  </div>

                  {taxFormData.fileName && (
                    <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <div className="flex items-center space-x-3">
                        <span className="text-green-600 dark:text-green-400">✅</span>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-green-800 dark:text-green-200">
                            File selected: {taxFormData.fileName}
                          </p>
                          <p className="text-xs text-green-600 dark:text-green-400">
                            Size: {((taxFormData.fileSize || 0) / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Form Completion Tracking */}
                <div className="space-y-3">
                  <h4 className="font-medium text-gray-800 dark:text-gray-200">Form Completion Checklist</h4>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={taxFormData.personalInfoCompleted || false}
                        onChange={(e) => handleTaxFormDataChange('personalInfoCompleted', e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        ✅ Steps 1-2: Personal Information and Filing Status completed
                      </span>
                    </label>
                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={taxFormData.dependentsCompleted || false}
                        onChange={(e) => handleTaxFormDataChange('dependentsCompleted', e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        ✅ Step 3: Claim Dependents (if applicable) completed
                      </span>
                    </label>
                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={taxFormData.adjustmentsCompleted || false}
                        onChange={(e) => handleTaxFormDataChange('adjustmentsCompleted', e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        ✅ Steps 4-5: Other Adjustments completed
                      </span>
                    </label>
                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={taxFormData.signedAndDated || false}
                        onChange={(e) => handleTaxFormDataChange('signedAndDated', e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        ✅ Form signed and dated
                      </span>
                    </label>
                  </div>
                </div>

                {/* Instructions */}
                <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  <div className="flex items-start space-x-3">
                    <span className="text-yellow-600 dark:text-yellow-400 text-xl">💡</span>
                    <div>
                      <h4 className="font-medium text-yellow-800 dark:text-yellow-200 mb-2">
                        How to Fill Out the W-4 Form:
                      </h4>
                      <ol className="text-sm text-yellow-700 dark:text-yellow-300 space-y-1 list-decimal list-inside">
                        <li>Try filling out the form in the viewer above first</li>
                        <li>If that doesn't work, download the PDF using the "Download W-4 Form" button</li>
                        <li>Open the downloaded PDF in Adobe Acrobat Reader (free download)</li>
                        <li>Fill out all required fields in the PDF</li>
                        <li>Save the completed PDF</li>
                        <li>Upload the completed PDF using the upload area above</li>
                        <li>Check all completion boxes before submitting</li>
                      </ol>
                      <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-2">
                        <strong>Need Adobe Reader?</strong> Download it free from <a href="https://get.adobe.com/reader/" target="_blank" rel="noopener noreferrer" className="underline">adobe.com</a>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          case 'i9Form':
            return (
              <div className="space-y-6">
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="flex items-start space-x-3">
                    <span className="text-blue-600 dark:text-blue-400 text-xl">📋</span>
                    <div>
                      <h4 className="font-medium text-blue-800 dark:text-blue-200 mb-2">
                        Complete the Official I-9 Form
                      </h4>
                      <p className="text-sm text-blue-700 dark:text-blue-300 mb-3">
                        Please download the fillable I-9 form, complete it using a PDF reader (like Adobe Acrobat), and upload the completed form.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <a
                          href="/forms/i-9.pdf"
                          download="I-9-Form.pdf"
                          className="inline-flex items-center btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          📥 Download I-9 Form
                        </a>
                        <button
                          onClick={() => window.open('/forms/i-9.pdf', '_blank')}
                          className="inline-flex items-center btn-override px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium focus:bg-green-700 active:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-500"
                        >
                          �️ View/Fill Online
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Embedded PDF Viewer */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-800 dark:text-gray-200">Fill Out Form Online</h4>
                  <div className="border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
                    <iframe
                      src="/forms/i-9.pdf#toolbar=1&navpanes=0"
                      width="100%"
                      height="700"
                      className="w-full"
                      title="I-9 Form"
                    />
                  </div>
                  <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                    <p className="text-sm text-yellow-700 dark:text-yellow-300">
                      <strong>Note:</strong> If the form above is not fillable in your browser, please download the PDF and fill it out using Adobe Acrobat Reader or another PDF editor, then upload the completed form below.
                    </p>
                  </div>
                </div>

                {/* File Upload Section */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-800 dark:text-gray-200">Upload Completed Form</h4>
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          // Validate file size (10MB limit)
                          if (file.size > 10 * 1024 * 1024) {
                            alert('File size must be less than 10MB.');
                            e.target.value = '';
                            return;
                          }
                          // Store file info in form data
                          handleTaxFormDataChange('uploadedFile', file);
                          handleTaxFormDataChange('fileName', file.name);
                          handleTaxFormDataChange('fileSize', file.size);
                        }
                      }}
                      className="hidden"
                      id="i9-upload"
                    />
                    <label htmlFor="i9-upload" className="cursor-pointer">
                      <div className="space-y-2">
                        <div className="mx-auto w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                          <span className="text-2xl">📁</span>
                        </div>
                        <div>
                          <p className="text-gray-600 dark:text-gray-400">
                            Click to upload your completed I-9 form
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-500">
                            PDF, JPG, or PNG files up to 10MB
                          </p>
                        </div>
                      </div>
                    </label>
                  </div>

                  {taxFormData.fileName && (
                    <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <div className="flex items-center space-x-3">
                        <span className="text-green-600 dark:text-green-400">✅</span>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-green-800 dark:text-green-200">
                            File selected: {taxFormData.fileName}
                          </p>
                          <p className="text-xs text-green-600 dark:text-green-400">
                            Size: {((taxFormData.fileSize || 0) / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Form Completion Tracking */}
                <div className="space-y-3">
                  <h4 className="font-medium text-gray-800 dark:text-gray-200">Form Completion Checklist</h4>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={taxFormData.section1Completed || false}
                        onChange={(e) => handleTaxFormDataChange('section1Completed', e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        ✅ Section 1: Employee Information and Attestation completed
                      </span>
                    </label>
                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={taxFormData.eligibilityVerified || false}
                        onChange={(e) => handleTaxFormDataChange('eligibilityVerified', e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        ✅ Work authorization status properly indicated
                      </span>
                    </label>
                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={taxFormData.signedAndDated || false}
                        onChange={(e) => handleTaxFormDataChange('signedAndDated', e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        ✅ Form signed and dated
                      </span>
                    </label>
                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={taxFormData.documentsReady || false}
                        onChange={(e) => handleTaxFormDataChange('documentsReady', e.target.checked)}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        ✅ I have acceptable documents ready for identity/work authorization verification
                      </span>
                    </label>
                  </div>
                </div>

                {/* Instructions */}
                <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  <div className="flex items-start space-x-3">
                    <span className="text-yellow-600 dark:text-yellow-400 text-xl">💡</span>
                    <div>
                      <h4 className="font-medium text-yellow-800 dark:text-yellow-200 mb-2">
                        How to Fill Out the I-9 Form:
                      </h4>
                      <ol className="text-sm text-yellow-700 dark:text-yellow-300 space-y-1 list-decimal list-inside">
                        <li>Try filling out the form in the viewer above first</li>
                        <li>If that doesn't work, download the PDF using the "Download I-9 Form" button</li>
                        <li>Open the downloaded PDF in Adobe Acrobat Reader (free download)</li>
                        <li>Complete Section 1 of the form only (Section 2 is for HR)</li>
                        <li>Save the completed PDF</li>
                        <li>Upload the completed PDF using the upload area above</li>
                        <li>Bring acceptable documents for identity and work authorization verification on your first day</li>
                      </ol>
                      <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-2">
                        <strong>Need Adobe Reader?</strong> Download it free from <a href="https://get.adobe.com/reader/" target="_blank" rel="noopener noreferrer" className="underline">adobe.com</a>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          case 'directDeposit':
            return (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Bank Name"
                    value={taxFormData.bankName || ''}
                    onChange={(e) => handleTaxFormDataChange('bankName', e.target.value)}
                    className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                  />
                  <input
                    type="text"
                    placeholder="Routing Number"
                    value={taxFormData.routingNumber || ''}
                    onChange={(e) => handleTaxFormDataChange('routingNumber', e.target.value)}
                    className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                  />
                  <input
                    type="text"
                    placeholder="Account Number"
                    value={taxFormData.accountNumber || ''}
                    onChange={(e) => handleTaxFormDataChange('accountNumber', e.target.value)}
                    className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                  />
                  <select
                    value={taxFormData.accountType || ''}
                    onChange={(e) => handleTaxFormDataChange('accountType', e.target.value)}
                    className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                  >
                    <option value="">Account Type</option>
                    <option value="checking">Checking</option>
                    <option value="savings">Savings</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Percentage of Paycheck (0-100%)"
                    min="0"
                    max="100"
                    value={taxFormData.percentage || ''}
                    onChange={(e) => handleTaxFormDataChange('percentage', e.target.value)}
                    className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                  />
                </div>
              </div>
            );
          case 'emergencyContact':
            return (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Contact Name"
                    value={taxFormData.contactName || ''}
                    onChange={(e) => handleTaxFormDataChange('contactName', e.target.value)}
                    className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                  />
                  <input
                    type="text"
                    placeholder="Relationship"
                    value={taxFormData.relationship || ''}
                    onChange={(e) => handleTaxFormDataChange('relationship', e.target.value)}
                    className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                  />
                  <input
                    type="tel"
                    placeholder="Primary Phone"
                    value={taxFormData.primaryPhone || ''}
                    onChange={(e) => handleTaxFormDataChange('primaryPhone', e.target.value)}
                    className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                  />
                  <input
                    type="tel"
                    placeholder="Secondary Phone (Optional)"
                    value={taxFormData.secondaryPhone || ''}
                    onChange={(e) => handleTaxFormDataChange('secondaryPhone', e.target.value)}
                    className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                  />
                  <input
                    type="email"
                    placeholder="Email Address"
                    value={taxFormData.email || ''}
                    onChange={(e) => handleTaxFormDataChange('email', e.target.value)}
                    className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                  />
                  <input
                    type="text"
                    placeholder="Address"
                    value={taxFormData.address || ''}
                    onChange={(e) => handleTaxFormDataChange('address', e.target.value)}
                    className="p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200"
                  />
                </div>
              </div>
            );
          default:
            return null;
        }
      };

      return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 dark:border-gray-600">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200">
                  {getTaxFormTitle(currentTaxForm)}
                </h2>
                <button
                  onClick={() => setCurrentTaxForm(null)}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  ✕
                </button>
              </div>
            </div>
            
            <div className="p-6">
              {/* Previously Submitted Documentation Check */}
              {isPreviouslySubmitted && (
                <div className="mb-6 p-6 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  <div className="flex items-start space-x-3">
                    <span className="text-yellow-600 dark:text-yellow-400 text-xl">📋</span>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-yellow-800 dark:text-yellow-200 mb-2">
                        Previously Submitted Documentation Found
                      </h3>
                      <p className="text-sm text-yellow-700 dark:text-yellow-300 mb-4">
                        We found that you previously submitted this documentation on {new Date(submissionDate).toLocaleDateString()}.
                      </p>
                      
                      {previousDocuments.length > 0 && (
                        <div className="mb-4">
                          <h4 className="font-medium text-yellow-800 dark:text-yellow-200 mb-2">Previous Documents:</h4>
                          <div className="space-y-2">
                            {previousDocuments.map((doc, index) => (
                              <div key={index} className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded border">
                                <div className="flex items-center space-x-3">
                                  <span className="text-lg">📄</span>
                                  <div>
                                    <p className="font-medium text-gray-800 dark:text-gray-200">{doc.name}</p>
                                    <p className="text-xs text-gray-500">Submitted: {new Date(doc.uploadDate).toLocaleDateString()}</p>
                                  </div>
                                </div>
                                <button
                                  onClick={() => window.open(doc.url, '_blank')}
                                  className="px-3 py-1 text-sm bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 rounded hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors"
                                >
                                  View
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      <div className="flex flex-col sm:flex-row gap-3">
                        <button
                          onClick={() => handleTaxFormDataChange('useExistingDocuments', true)}
                          className="flex-1 btn-override px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium focus:bg-green-700 active:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-500"
                        >
                          ✅ Use Existing Documentation
                        </button>
                        <button
                          onClick={() => {
                            handleTaxFormDataChange('previouslySubmitted', false);
                            handleTaxFormDataChange('useExistingDocuments', false);
                          }}
                          className="btn-override flex-1 btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:bg-blue-700 active:bg-blue-800 transition-colors font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          📝 Submit New Documentation
                        </button>
                        <button
                          onClick={() => {
                            // Mark for review
                            handleTaxFormDataChange('needsReview', true);
                            handleTaxFormDataChange('reviewReason', 'Candidate has multiple versions of documentation');
                          }}
                          className="btn-override flex-1 btn-override px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 focus:bg-orange-700 active:bg-orange-800 transition-colors font-medium focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-orange-700 active:bg-orange-800 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        >
                          🔍 Request Review
                        </button>
                      </div>
                      
                      <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-800">
                        <p className="text-xs text-blue-700 dark:text-blue-300">
                          <strong>Note:</strong> If you choose to use existing documentation, it will be transferred to this system. 
                          If you submit new documentation, it will replace the previous version. 
                          If you need both versions reviewed, please select "Request Review."
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Show skip option for those who already submitted elsewhere */}
              {!isPreviouslySubmitted && (
                <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="flex items-start space-x-3">
                    <span className="text-blue-600 dark:text-blue-400 text-lg">💡</span>
                    <div className="flex-1">
                      <h4 className="font-medium text-blue-800 dark:text-blue-200 mb-2">
                        Already submitted this documentation elsewhere?
                      </h4>
                      <p className="text-sm text-blue-700 dark:text-blue-300 mb-3">
                        If you've already provided this documentation through email, in-person, or another system, you can indicate that here.
                      </p>
                      <button
                        onClick={() => {
                          handleTaxFormDataChange('submittedElsewhere', true);
                          handleTaxFormDataChange('needsReview', true);
                          handleTaxFormDataChange('reviewReason', 'Documentation submitted through alternative method');
                        }}
                        className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        📧 Mark as Previously Submitted Elsewhere
                      </button>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Only show form fields if not using existing documentation */}
              {(!isPreviouslySubmitted || !taxFormData.useExistingDocuments) && !taxFormData.submittedElsewhere && (
                <div>
                  {renderFormFields()}
                </div>
              )}
              
              {/* Show confirmation for existing documentation */}
              {taxFormData.useExistingDocuments && (
                <div className="text-center py-8">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full mb-4">
                    <span className="text-2xl">✅</span>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">
                    Using Existing Documentation
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    Your previously submitted {getTaxFormTitle(currentTaxForm)} will be used for this application.
                  </p>
                </div>
              )}
              
              {/* Show confirmation for documentation submitted elsewhere */}
              {taxFormData.submittedElsewhere && (
                <div className="text-center py-8">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-orange-100 dark:bg-orange-900 rounded-full mb-4">
                    <span className="text-2xl">📧</span>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">
                    Documentation Submitted Elsewhere
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    You've indicated that this documentation was submitted through an alternative method.
                    Our team will review and link your existing documentation to this application.
                  </p>
                  <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded border border-yellow-200 dark:border-yellow-800">
                    <p className="text-sm text-yellow-700 dark:text-yellow-300">
                      <strong>Next Steps:</strong> Our HR team will verify your existing documentation and update your status accordingly. 
                      You may be contacted if additional information is needed.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700">
              <div className="flex justify-end space-x-4">
                <button
                  onClick={() => setCurrentTaxForm(null)}
                  className="btn-override px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Cancel
                </button>
                <button
                  onClick={submitTaxForm}
                  disabled={submittingTaxForm || 
                    (currentTaxForm === 'i9Form' && !taxFormData.useExistingDocuments && !taxFormData.submittedElsewhere && (!taxFormData.uploadedFile || !taxFormData.section1Completed || !taxFormData.signedAndDated)) ||
                    (currentTaxForm === 'w4Form' && !taxFormData.useExistingDocuments && !taxFormData.submittedElsewhere && (!taxFormData.uploadedFile || !taxFormData.personalInfoCompleted || !taxFormData.signedAndDated))
                  }
                  className="btn-override px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {submittingTaxForm ? 'Saving...' : 
                   taxFormData.useExistingDocuments ? 'Confirm Existing Documentation' : 
                   taxFormData.submittedElsewhere ? 'Confirm Alternative Submission' : 
                   'Save Form'}
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    };

    return (
      <div className="p-4 md:p-8 bg-gray-50 dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl mx-auto text-center">
        {/* Employment Application Modal */}
        {showEmploymentForm && <EmploymentApplicationModal />}
        
        {/* Tax Form Modal */}
        {currentTaxForm && <TaxFormModal />}
        <h2 className="text-3xl font-bold mb-6 text-blue-700 dark:text-blue-300">Candidate Status Check</h2>
        <div className="flex flex-col sm:flex-row justify-center items-center gap-4 mb-6">
          <input
            type="text"
            className="w-full sm:w-2/3 p-3 rounded-md border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Enter Your Job ID"
            value={jobId}
            onChange={(e) => setJobId(e.target.value)}
          />
          <button
            onClick={handleCheckStatus}
            disabled={loading || !jobId}
            className="w-full sm:w-1/3 p-3 rounded-md bg-blue-600 text-white font-bold hover:bg-blue-700 disabled:bg-blue-400 transition-colors duration-200"
          >
            {loading ? 'Checking...' : 'Check Status'}
          </button>
        </div>

        {statusMessage && (
          <p className={`mt-4 font-medium ${candidateData ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
            {statusMessage}
          </p>
        )}

        {candidateData && (
          <div className="mt-8 space-y-6">
            {/* Notification Section */}
            {candidateData.candidateNotification && !candidateData.candidateNotification.read && (
              <div className="p-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg shadow-md">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <span className="text-2xl">🎉</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-green-800 dark:text-green-200 mb-2">
                      Interview Confirmed!
                    </h3>
                    <p className="text-green-700 dark:text-green-300 mb-3">
                      {candidateData.candidateNotification.message}
                    </p>
                    <div className="text-sm text-green-600 dark:text-green-400 mb-4">
                      Confirmed on: {new Date(candidateData.candidateNotification.timestamp).toLocaleString()}
                    </div>
                    <button
                      onClick={markNotificationAsRead}
                      className="btn-override btn-override px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 focus:bg-green-700 active:bg-green-800 transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:bg-green-700 active:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      Got it!
                    </button>
                  </div>
                  <button
                    onClick={markNotificationAsRead}
                    className="flex-shrink-0 text-green-500 hover:text-green-700 transition-colors"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            {/* Timeline Component */}
            <div className="p-6 bg-white dark:bg-gray-700 rounded-lg shadow-md">
              <CandidateTimeline currentStatus={candidateData.status} />
            </div>

            {/* Employment Application Section */}
            <div className="p-6 bg-white dark:bg-gray-700 rounded-lg shadow-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100">📋 Employment Application</h3>
                {candidateData.employmentApplication?.completed ? (
                  <span className="bg-green-100 text-green-800 text-sm font-medium px-3 py-1 rounded-full dark:bg-green-900 dark:text-green-200">
                    ✅ Completed
                  </span>
                ) : (
                  <span className="bg-yellow-100 text-yellow-800 text-sm font-medium px-3 py-1 rounded-full dark:bg-yellow-900 dark:text-yellow-200">
                    ⏳ Pending
                  </span>
                )}
              </div>
              
              {candidateData.employmentApplication?.completed ? (
                <div className="space-y-3">
                  <p className="text-green-700 dark:text-green-300">
                    ✅ Your employment application has been submitted successfully!
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Submitted on: {new Date(candidateData.employmentApplication.submittedAt).toLocaleString()}
                  </p>
                  <button
                    onClick={() => setShowEmploymentForm(true)}
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 text-sm underline"
                  >
                    View/Edit Application
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-gray-700 dark:text-gray-300">
                    Please complete your employment application to proceed with the hiring process.
                  </p>
                  <button
                    onClick={() => setShowEmploymentForm(true)}
                    className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                  >
                    📝 Fill Out Application
                  </button>
                </div>
              )}
            </div>

            {/* Tax Documents Section */}
            <div className="p-6 bg-white dark:bg-gray-700 rounded-lg shadow-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-100">📄 Tax & Employment Documents</h3>
                {getMissingDocuments().length === 0 ? (
                  <span className="bg-green-100 text-green-800 text-sm font-medium px-3 py-1 rounded-full dark:bg-green-900 dark:text-green-200">
                    ✅ All Complete
                  </span>
                ) : (
                  <span className="bg-red-100 text-red-800 text-sm font-medium px-3 py-1 rounded-full dark:bg-red-900 dark:text-red-200">
                    ⚠️ {getMissingDocuments().length} Missing
                  </span>
                )}
              </div>
              
              {getMissingDocuments().length > 0 && (
                <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  <p className="text-yellow-800 dark:text-yellow-200 font-medium mb-2">
                    ⚠️ Missing Required Documents:
                  </p>
                  <ul className="text-sm text-yellow-700 dark:text-yellow-300 space-y-1">
                    {getMissingDocuments().map(doc => (
                      <li key={doc}>• {getTaxFormTitle(doc)}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {['w4Form', 'i9Form', 'directDeposit', 'emergencyContact'].map(formType => {
                  const isCompleted = candidateData?.taxDocuments?.[formType]?.completed;
                  const formData = candidateData?.taxDocuments?.[formType]?.data;
                  return (
                    <div key={formType} className={`p-4 rounded-lg border-2 ${
                      isCompleted 
                        ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/20' 
                        : 'border-gray-200 bg-gray-50 dark:border-gray-600 dark:bg-gray-600'
                    }`}>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-800 dark:text-gray-200">
                          {getTaxFormTitle(formType)}
                        </h4>
                        {isCompleted ? (
                          <span className="text-green-600 dark:text-green-400 text-xl">✅</span>
                        ) : (
                          <span className="text-red-600 dark:text-red-400 text-xl">❌</span>
                        )}
                      </div>
                      
                      {/* Check for alternative submission methods */}
                      {!isCompleted && (
                        <div className="mb-3">
                          {formData?.submittedElsewhere && (
                            <div className="p-2 bg-orange-100 dark:bg-orange-900/20 rounded border border-orange-200 dark:border-orange-800">
                              <div className="flex items-center space-x-2">
                                <span className="text-orange-600 dark:text-orange-400">📧</span>
                                <span className="text-xs text-orange-700 dark:text-orange-300 font-medium">
                                  Submitted elsewhere - Pending verification
                                </span>
                              </div>
                            </div>
                          )}
                          
                          {formData?.useExistingDocuments && (
                            <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-800">
                              <div className="flex items-center space-x-2">
                                <span className="text-blue-600 dark:text-blue-400">🔄</span>
                                <span className="text-xs text-blue-700 dark:text-blue-300 font-medium">
                                  Using previous documentation - Being processed
                                </span>
                              </div>
                            </div>
                          )}
                          
                          {formData?.needsReview && (
                            <div className="p-2 bg-yellow-100 dark:bg-yellow-900/20 rounded border border-yellow-200 dark:border-yellow-800">
                              <div className="flex items-center space-x-2">
                                <span className="text-yellow-600 dark:text-yellow-400">🔍</span>
                                <span className="text-xs text-yellow-700 dark:text-yellow-300 font-medium">
                                  Under review - {formData.reviewReason || 'Additional verification needed'}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Show uploaded file for I-9 and W-4 forms */}
                      {isCompleted && (formType === 'i9Form' || formType === 'w4Form') && formData?.uploadedFileURL && (
                        <div className="mb-3 p-2 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-800">
                          <a 
                            href={formData.uploadedFileURL} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 text-sm flex items-center space-x-2"
                          >
                            <span>📄</span>
                            <span>View Uploaded {formType === 'i9Form' ? 'I-9' : 'W-4'}: {formData.originalFileName}</span>
                          </a>
                        </div>
                      )}
                      
                      <button
                        onClick={() => openTaxForm(formType)}
                        className={`w-full py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
                          isCompleted
                            ? 'bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-800 dark:text-green-200 dark:hover:bg-green-700'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        {isCompleted ? 'View/Edit' : ((formType === 'i9Form' || formType === 'w4Form') ? 'Download & Upload' : 'Complete Form')}
                      </button>
                      {isCompleted && (
                        <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                          Completed: {new Date(candidateData.taxDocuments[formType].submittedAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Client Interview Date Selection - Only show when status is "Client Interview Needed" and not yet confirmed */}
            {candidateData.status === 'Client Interview Needed' && !candidateData.interviewConfirmed && (
              <div className="p-6 bg-white dark:bg-gray-700 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-100">📅 Select Your Available Interview Times</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Please select 3 different dates and times when you would be available for your client interview. This helps us coordinate the best time that works for both you and the client.
                </p>
                
                <div className="space-y-4">
                  {[1, 2, 3].map((slot, index) => (
                    <div key={slot} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 bg-gray-50 dark:bg-gray-600">
                      <h4 className="font-medium text-gray-800 dark:text-gray-200 mb-3">Option {slot}</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Preferred Date
                          </label>
                          <input
                            type="date"
                            min={new Date().toISOString().split('T')[0]}
                            value={availableTimes[index]?.date || ''}
                            onChange={(e) => handleAvailableTimeChange(index, 'date', e.target.value)}
                            className="w-full p-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Preferred Time
                          </label>
                          <select 
                            value={availableTimes[index]?.time || ''}
                            onChange={(e) => handleAvailableTimeChange(index, 'time', e.target.value)}
                            className="w-full p-3 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="">Select a time</option>
                            <option value="09:00">9:00 AM</option>
                            <option value="09:30">9:30 AM</option>
                            <option value="10:00">10:00 AM</option>
                            <option value="10:30">10:30 AM</option>
                            <option value="11:00">11:00 AM</option>
                            <option value="11:30">11:30 AM</option>
                            <option value="12:00">12:00 PM</option>
                            <option value="12:30">12:30 PM</option>
                            <option value="13:00">1:00 PM</option>
                            <option value="13:30">1:30 PM</option>
                            <option value="14:00">2:00 PM</option>
                            <option value="14:30">2:30 PM</option>
                            <option value="15:00">3:00 PM</option>
                            <option value="15:30">3:30 PM</option>
                            <option value="16:00">4:00 PM</option>
                            <option value="16:30">4:30 PM</option>
                            <option value="17:00">5:00 PM</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="mt-6">
                  <button
                    onClick={handleSubmitAvailableTimes}
                    disabled={submittingTimes}
                    className="w-full md:w-auto btn-override px-6 py-3 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors duration-200 flex items-center justify-center space-x-2 focus:bg-green-700 active:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    <span>📋</span>
                    <span>{submittingTimes ? 'Submitting...' : 'Submit Available Times'}</span>
                  </button>
                </div>
                
                <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="flex items-start space-x-3">
                    <span className="text-blue-600 dark:text-blue-400 mt-1">ℹ️</span>
                    <div className="text-sm text-blue-700 dark:text-blue-300">
                      <p className="font-medium mb-1">Next Steps:</p>
                      <p>Once you submit your available times, our team will coordinate with the client and confirm the interview schedule with you via email within 24-48 hours.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Application Details */}
            <div className="p-6 bg-white dark:bg-gray-700 rounded-lg shadow-md text-left">
              <h3 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-100">Application Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <p className="text-gray-700 dark:text-gray-300">
                  <span className="font-bold">Candidate:</span> {candidateData.name}
                </p>
                <p className="text-gray-700 dark:text-gray-300">
                  <span className="font-bold">Job ID:</span> {candidateData.jobId}
                </p>
                <p className="text-gray-700 dark:text-gray-300">
                  <span className="font-bold">Last Updated:</span> {new Date(candidateData.lastUpdated).toLocaleString()}
                </p>
              </div>
              
              {/* Resume Section */}
              <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-600 rounded-lg">
                <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-3">📄 Resume</h4>
                {candidateData.resumeURL ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                      <a 
                        href={candidateData.resumeURL} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-green-700 dark:text-green-300 hover:text-green-900 dark:hover:text-green-100 underline flex items-center font-medium"
                      >
                        📎 {candidateData.resumeFileName || 'View Resume'}
                      </a>
                      <span className="text-sm text-green-600 dark:text-green-400 font-medium">✅ Uploaded</span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Resume successfully uploaded. You can upload a new version anytime.
                    </p>
                    
                    {/* Allow re-upload */}
                    <div className="pt-2 border-t border-gray-200 dark:border-gray-500">
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Update your resume:</p>
                      <div className="flex items-center space-x-3">
                        <input
                          type="file"
                          id="resume-upload"
                          accept=".pdf,.doc,.docx"
                          onChange={handleFileSelect}
                          className="text-sm text-gray-600 dark:text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 file:cursor-pointer"
                        />
                        {selectedFile && (
                          <button
                            onClick={handleResumeUpload}
                            disabled={uploading}
                            className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-sm font-medium transition-colors duration-200 flex items-center space-x-2 focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {uploading ? (
                              <>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                <span>Uploading...</span>
                              </>
                            ) : (
                              <>
                                <span>📤</span>
                                <span>Upload New Resume</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                      <p className="text-sm text-yellow-800 dark:text-yellow-200 mb-3 font-medium">
                        📋 If you haven't already uploaded a resume, please do so here
                      </p>
                      <p className="text-xs text-yellow-700 dark:text-yellow-300">
                        Accepted formats: PDF, DOC, DOCX • Maximum size: 5MB
                      </p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <input
                        type="file"
                        id="resume-upload"
                        accept=".pdf,.doc,.docx"
                        onChange={handleFileSelect}
                        className="text-sm text-gray-600 dark:text-gray-400 file:mr-4 file:py-3 file:px-6 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 file:cursor-pointer file:transition-colors file:duration-200"
                      />
                      {selectedFile && (
                        <button
                          onClick={handleResumeUpload}
                          disabled={uploading}
                          className="btn-override px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-green-400 disabled:cursor-not-allowed text-sm font-medium transition-colors duration-200 flex items-center space-x-2 focus:bg-green-700 active:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-500"
                        >
                          {uploading ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <span>📤</span>
                              <span>Upload Resume</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    {selectedFile && (
                      <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                        <p className="text-sm text-blue-800 dark:text-blue-200 font-medium">
                          📄 Selected: {selectedFile.name}
                        </p>
                        <p className="text-xs text-blue-600 dark:text-blue-300">
                          Size: {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Next Steps */}
              <div className="mb-4">
                <p className="text-lg font-medium text-blue-700 dark:text-blue-300 mb-2">
                  Next Steps:
                </p>
                <p className="text-gray-700 dark:text-gray-300">
                  {statusDetails[candidateData.status] || "No detailed information available at this time."}
                </p>
              </div>

              {/* Recruiter Notes */}
              {candidateData.notes && (
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border-l-4 border-blue-500">
                  <h4 className="font-semibold text-blue-800 dark:text-blue-300 mb-2">💬 Message from Recruiter:</h4>
                  <p className="text-blue-700 dark:text-blue-200 whitespace-pre-wrap">{candidateData.notes}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Main App layout
  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200 p-4">
      
      {/* Header with Logo */}
      <div className="w-full max-w-none mx-auto mb-8">
        <div className="flex items-center justify-center mb-6">
          <div className="flex items-center space-x-4">
            <img 
              src="https://tse1.mm.bing.net/th/id/OIP.p8mLCLN8AK-2Ef8nxLcRPQHaHa?pid=ImgDet&w=200&h=200&c=7&dpr=1.5&o=7&rm=3" 
              alt="Company Logo" 
              className="w-16 h-16 md:w-20 md:h-20 rounded-full shadow-lg border-4 border-white dark:border-gray-800 bg-white"
            />
            <div className="text-center">
              <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Recruitment Portal
              </h1>
              <p className="text-sm md:text-base text-gray-600 dark:text-gray-400 font-medium">
                Track Your Application Status
              </p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Access Form Modal for Recruiter */}
      {showAccessForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-2xl max-w-md w-full mx-4 border border-gray-200 dark:border-gray-700">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🔐</span>
              </div>
              <h3 className="text-xl font-bold text-gray-800 dark:text-gray-200">
                Recruiter Access Required
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                Enter the access code to unlock recruiter dashboard
              </p>
            </div>
            <input
              type="password"
              className="w-full p-4 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-6 transition-all duration-200"
              placeholder="Enter access code..."
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleRecruiterAccess()}
            />
            <div className="flex gap-3">
              <button
                onClick={handleRecruiterAccess}
                className="flex-1 p-4 rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 text-white font-bold hover:from-blue-600 hover:to-purple-700 transition-all duration-300 transform hover:scale-105 shadow-lg"
              >
                Access Dashboard
              </button>
              <button
                onClick={() => {
                  setShowAccessForm(false);
                  setAccessCode('');
                }}
                className="flex-1 p-4 rounded-xl bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 font-bold hover:bg-gray-300 dark:hover:bg-gray-500 transition-all duration-300 transform hover:scale-105"
              >
                Cancel
              </button>
            </div>
            
            {/* Link to Login Form */}
            <div className="mt-4 text-center">
              <button
                onClick={() => {
                  setShowAccessForm(false);
                  setShowLoginForm(true);
                  setAccessCode('');
                }}
                className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 underline"
              >
                Or login with username & password
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Username/Password Login Form Modal */}
      {showLoginForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl shadow-2xl max-w-sm w-full mx-4 border border-gray-200 dark:border-gray-700">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🔐</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200 mb-2">Welcome Back</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">Log in to your account</p>
            </div>
            
            {loginError && (
              <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm">
                {loginError}
              </div>
            )}
            
            <form onSubmit={(e) => { e.preventDefault(); handleLogin(); }} className="space-y-6">
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email or Username
                </label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  required
                  value={loginData.username}
                  onChange={(e) => setLoginData({ ...loginData, username: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition duration-200 ease-in-out"
                  placeholder="Enter your email or username"
                />
              </div>
              
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  required
                  value={loginData.password}
                  onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition duration-200 ease-in-out"
                  placeholder="Enter your password"
                />
              </div>
              
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold py-3 px-4 rounded-xl hover:from-blue-700 hover:to-blue-800 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition duration-200 ease-in-out transform hover:scale-105"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowLoginForm(false);
                    setLoginData({ username: '', password: '' });
                    setLoginError('');
                  }}
                  className="flex-1 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 font-semibold py-3 px-4 rounded-xl hover:bg-gray-300 dark:hover:bg-gray-500 transition duration-200 ease-in-out transform hover:scale-105"
                >
                  Cancel
                </button>
              </div>
            </form>
            
            {/* Link back to Access Code */}
            <div className="mt-4 text-center">
              <button
                onClick={() => {
                  setShowLoginForm(false);
                  setShowAccessForm(true);
                  setLoginData({ username: '', password: '' });
                  setLoginError('');
                }}
                className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 underline"
              >
                Or use access code instead
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center justify-center space-x-4 mb-8 bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700">
        
        {/* Candidate View Button - Always Visible */}
        <button
          onClick={() => setCurrentView('candidate')}
          className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 ${
            currentView === 'candidate' 
              ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg' 
              : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 shadow-md'
          }`}
        >
          🔍 Check Application Status
        </button>

        {/* Recruiter Access - Show login and access code options */}
        {!isRecruiterUnlocked ? (
          <div className="flex space-x-3">
            <button
              onClick={() => setShowLoginForm(true)}
              className="px-4 py-3 rounded-xl font-semibold bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 transition-all duration-300 transform hover:scale-105 shadow-md"
            >
              🔐 Staff Login
            </button>
            <button
              onClick={() => setShowAccessForm(true)}
              className="px-4 py-3 rounded-xl font-semibold bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600 transition-all duration-300 transform hover:scale-105 shadow-md"
            >
              � Access Code
            </button>
          </div>
        ) : (
          <div className="flex space-x-3">
            <button
              onClick={() => setCurrentView('recruiter')}
              className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 ${
                currentView === 'recruiter' 
                  ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg' 
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 shadow-md'
              }`}
            >
              👥 Recruiter Dashboard
            </button>
            <button
              onClick={handleRecruiterLogout}
              className="px-4 py-3 rounded-xl bg-gradient-to-r from-red-500 to-red-600 text-white hover:from-red-600 hover:to-red-700 transition-all duration-300 transform hover:scale-105 shadow-md"
              title="Logout"
            >
              🚪
            </button>
          </div>
        )}
      </div>

      {/* Main Content */}
      {currentView === 'recruiter' && isRecruiterUnlocked ? <RecruiterDashboard /> : <CandidateView />}

      {/* Message Notification */}
      {message.show && (
        <div 
          className={`fixed top-5 right-5 z-50 px-6 py-4 rounded-xl shadow-lg transition-all duration-300 transform ${
            message.show ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
          } ${
            message.isError 
              ? 'bg-red-500 text-white' 
              : 'bg-green-500 text-white'
          }`}
          style={{
            fontFamily: 'Inter, sans-serif'
          }}
        >
          {message.text}
        </div>
      )}
    </div>
  );
}
