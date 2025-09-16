import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, updateDoc, onSnapshot, collection, query, where, addDoc, getDocs, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { JobForm, ClientForm, CandidateForm } from './ATSForms.jsx';

// Placeholder forms for demonstration. In a real app, these would be separate, more complex components.
const FormModal = ({ title, isOpen, onClose, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 dark:border-gray-600">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">{title}</h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              ✕
            </button>
          </div>
        </div>
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
};

// Simple placement form component
const PlacementForm = ({ isOpen, onClose, onSubmit, editingPlacement = null, candidates = [], jobs = [], clients = [] }) => {
  const [formData, setFormData] = useState(editingPlacement || {
    candidateId: '',
    jobId: '',
    clientId: '',
    startDate: '',
    salary: '',
    type: 'Permanent',
    billingRate: '',
    status: 'active'
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const candidate = candidates.find(c => c.id === formData.candidateId);
    const job = jobs.find(j => j.id === formData.jobId);
    const client = clients.find(c => c.id === formData.clientId);
    
    onSubmit({
      ...formData,
      id: editingPlacement?.id || Date.now().toString(),
      candidate: candidate ? `${candidate.firstName} ${candidate.lastName}` : '',
      job: job ? job.title : '',
      client: client ? client.name : '',
      createdAt: editingPlacement?.createdAt || new Date()
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <FormModal title={editingPlacement ? "Edit Placement" : "New Placement"} isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Candidate</label>
          <select
            value={formData.candidateId}
            onChange={(e) => setFormData({ ...formData, candidateId: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            required
          >
            <option value="">Select Candidate</option>
            {candidates.map(candidate => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.firstName} {candidate.lastName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Job</label>
          <select
            value={formData.jobId}
            onChange={(e) => setFormData({ ...formData, jobId: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            required
          >
            <option value="">Select Job</option>
            {jobs.map(job => (
              <option key={job.id} value={job.id}>
                {job.title} - {job.client}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Start Date</label>
            <input
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Type</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="Permanent">Permanent</option>
              <option value="Contract">Contract</option>
              <option value="Temporary">Temporary</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Salary</label>
            <input
              type="text"
              value={formData.salary}
              onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              placeholder="$75,000"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Billing Rate</label>
            <input
              type="text"
              value={formData.billingRate}
              onChange={(e) => setFormData({ ...formData, billingRate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              placeholder="$45/hour"
              required
            />
          </div>
        </div>
        <div className="flex justify-end space-x-3 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {editingPlacement ? 'Update' : 'Create'} Placement
          </button>
        </div>
      </form>
    </FormModal>
  );
};

// Simple interview form component
const InterviewForm = ({ isOpen, onClose, onSubmit, editingInterview = null, candidates = [], jobs = [] }) => {
  const [formData, setFormData] = useState(editingInterview || {
    candidateId: '',
    jobId: '',
    date: '',
    time: '',
    type: 'Phone',
    interviewer: '',
    notes: '',
    status: 'scheduled'
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const candidate = candidates.find(c => c.id === formData.candidateId);
    const job = jobs.find(j => j.id === formData.jobId);
    
    onSubmit({
      ...formData,
      id: editingInterview?.id || Date.now().toString(),
      candidate: candidate ? `${candidate.firstName} ${candidate.lastName}` : '',
      job: job ? job.title : '',
      createdAt: editingInterview?.createdAt || new Date()
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <FormModal title={editingInterview ? "Edit Interview" : "Schedule Interview"} isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Candidate</label>
          <select
            value={formData.candidateId}
            onChange={(e) => setFormData({ ...formData, candidateId: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            required
          >
            <option value="">Select Candidate</option>
            {candidates.map(candidate => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.firstName} {candidate.lastName}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Job</label>
          <select
            value={formData.jobId}
            onChange={(e) => setFormData({ ...formData, jobId: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            required
          >
            <option value="">Select Job</option>
            {jobs.map(job => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Date</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Time</label>
            <input
              type="time"
              value={formData.time}
              onChange={(e) => setFormData({ ...formData, time: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Type</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="Phone">Phone</option>
              <option value="Video">Video</option>
              <option value="In-Person">In-Person</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Interviewer</label>
            <input
              type="text"
              value={formData.interviewer}
              onChange={(e) => setFormData({ ...formData, interviewer: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              placeholder="John Smith"
              required
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes</label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            rows="3"
            placeholder="Interview notes..."
          />
        </div>
        <div className="flex justify-end space-x-3 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {editingInterview ? 'Update' : 'Schedule'} Interview
          </button>
        </div>
      </form>
    </FormModal>
  );
};

// Timesheet form component
const TimesheetForm = ({ isOpen, onClose, onSubmit, editingTimesheet = null, placements = [] }) => {
  const [formData, setFormData] = useState(editingTimesheet || {
    placementId: '',
    week: '',
    hours: { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0, sun: 0 },
    rate: '',
    overtime: { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0, sun: 0 },
    overtimeRate: '',
    notes: '',
    status: 'draft'
  });

  const calculateTotalHours = (hours) => {
    return Object.values(hours).reduce((sum, h) => sum + (parseFloat(h) || 0), 0);
  };

  const calculateTotal = () => {
    const regularHours = calculateTotalHours(formData.hours);
    const overtimeHours = calculateTotalHours(formData.overtime);
    const rate = parseFloat(formData.rate) || 0;
    const overtimeRate = parseFloat(formData.overtimeRate) || (rate * 1.5);
    return (regularHours * rate) + (overtimeHours * overtimeRate);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const placement = placements.find(p => p.id === formData.placementId);
    
    onSubmit({
      ...formData,
      id: editingTimesheet?.id || Date.now().toString(),
      contractor: placement ? placement.candidate : '',
      client: placement ? placement.client : '',
      totalHours: calculateTotalHours(formData.hours),
      totalOvertime: calculateTotalHours(formData.overtime),
      totalAmount: calculateTotal(),
      createdAt: editingTimesheet?.createdAt || new Date()
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <FormModal title={editingTimesheet ? "Edit Timesheet" : "New Timesheet"} isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Placement</label>
          <select
            value={formData.placementId}
            onChange={(e) => setFormData({ ...formData, placementId: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            required
          >
            <option value="">Select Placement</option>
            {placements.filter(p => p.status === 'active').map(placement => (
              <option key={placement.id} value={placement.id}>
                {placement.candidate} at {placement.client}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Week Starting</label>
            <input
              type="date"
              value={formData.week}
              onChange={(e) => setFormData({ ...formData, week: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Hourly Rate ($)</label>
            <input
              type="number"
              step="0.01"
              value={formData.rate}
              onChange={(e) => setFormData({ ...formData, rate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              placeholder="45.00"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Regular Hours</label>
          <div className="grid grid-cols-7 gap-2">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => {
              const dayKey = day.toLowerCase().slice(0, 3);
              return (
                <div key={day}>
                  <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">{day}</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="24"
                    value={formData.hours[dayKey] || 0}
                    onChange={(e) => setFormData({
                      ...formData,
                      hours: { ...formData.hours, [dayKey]: parseFloat(e.target.value) || 0 }
                    })}
                    className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-1 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              );
            })}
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Total: {calculateTotalHours(formData.hours)} hours
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Overtime Hours</label>
          <div className="grid grid-cols-7 gap-2">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => {
              const dayKey = day.toLowerCase().slice(0, 3);
              return (
                <div key={day}>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="24"
                    value={formData.overtime[dayKey] || 0}
                    onChange={(e) => setFormData({
                      ...formData,
                      overtime: { ...formData.overtime, [dayKey]: parseFloat(e.target.value) || 0 }
                    })}
                    className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-1 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes</label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            rows="3"
            placeholder="Additional notes..."
          />
        </div>

        <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
          <p className="text-sm font-medium text-gray-900 dark:text-white">
            Total Amount: ${calculateTotal().toFixed(2)}
          </p>
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {editingTimesheet ? 'Update' : 'Submit'} Timesheet
          </button>
        </div>
      </form>
    </FormModal>
  );
};

// Invoice form component
const InvoiceForm = ({ isOpen, onClose, onSubmit, editingInvoice = null, clients = [], timesheets = [] }) => {
  const [formData, setFormData] = useState(editingInvoice || {
    clientId: '',
    invoiceNumber: '',
    date: new Date().toISOString().split('T')[0],
    dueDate: '',
    lineItems: [{ description: '', quantity: 1, rate: 0, amount: 0 }],
    notes: '',
    status: 'draft',
    taxRate: 0
  });

  const calculateLineTotal = (item) => {
    return (parseFloat(item.quantity) || 0) * (parseFloat(item.rate) || 0);
  };

  const calculateSubtotal = () => {
    return formData.lineItems.reduce((sum, item) => sum + calculateLineTotal(item), 0);
  };

  const calculateTax = () => {
    return calculateSubtotal() * (parseFloat(formData.taxRate) || 0) / 100;
  };

  const calculateTotal = () => {
    return calculateSubtotal() + calculateTax();
  };

  const addLineItem = () => {
    setFormData({
      ...formData,
      lineItems: [...formData.lineItems, { description: '', quantity: 1, rate: 0, amount: 0 }]
    });
  };

  const removeLineItem = (index) => {
    setFormData({
      ...formData,
      lineItems: formData.lineItems.filter((_, i) => i !== index)
    });
  };

  const updateLineItem = (index, field, value) => {
    const newItems = [...formData.lineItems];
    newItems[index] = { ...newItems[index], [field]: value };
    newItems[index].amount = calculateLineTotal(newItems[index]);
    setFormData({ ...formData, lineItems: newItems });
  };

  const generateInvoiceNumber = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `INV-${year}${month}-${random}`;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const client = clients.find(c => c.id === formData.clientId);
    
    onSubmit({
      ...formData,
      id: editingInvoice?.id || Date.now().toString(),
      number: formData.invoiceNumber || generateInvoiceNumber(),
      client: client ? client.name : '',
      subtotal: calculateSubtotal(),
      tax: calculateTax(),
      amount: calculateTotal(),
      createdAt: editingInvoice?.createdAt || new Date()
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 dark:border-gray-600">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-200">
              {editingInvoice ? 'Edit Invoice' : 'New Invoice'}
            </h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
              <span className="text-2xl">×</span>
            </button>
          </div>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Client</label>
              <select
                value={formData.clientId}
                onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                required
              >
                <option value="">Select Client</option>
                {clients.map(client => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Invoice Number</label>
              <input
                type="text"
                value={formData.invoiceNumber}
                onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                placeholder="Auto-generated if empty"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Invoice Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Due Date</label>
              <input
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Line Items</h3>
              <button
                type="button"
                onClick={addLineItem}
                className="btn-override px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors focus:bg-green-700 active:bg-green-800 focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                Add Item
              </button>
            </div>
            
            <div className="space-y-3">
              {formData.lineItems.map((item, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-5">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                      placeholder="Description"
                      required
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateLineItem(index, 'quantity', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                      placeholder="Qty"
                      required
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      step="0.01"
                      value={item.rate}
                      onChange={(e) => updateLineItem(index, 'rate', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                      placeholder="Rate"
                      required
                    />
                  </div>
                  <div className="col-span-2">
                    <span className="text-gray-900 dark:text-white font-medium">
                      ${calculateLineTotal(item).toFixed(2)}
                    </span>
                  </div>
                  <div className="col-span-1">
                    {formData.lineItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeLineItem(index)}
                        className="text-red-600 hover:text-red-800 dark:text-red-400"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Tax Rate (%)</label>
              <input
                type="number"
                step="0.01"
                value={formData.taxRate}
                onChange={(e) => setFormData({ ...formData, taxRate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
                placeholder="8.25"
              />
            </div>
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>${calculateSubtotal().toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax:</span>
                  <span>${calculateTax().toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t border-gray-300 dark:border-gray-600 pt-2">
                  <span>Total:</span>
                  <span>${calculateTotal().toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              rows="3"
              placeholder="Payment terms, additional notes..."
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {editingInvoice ? 'Update' : 'Create'} Invoice
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Document upload form component
const DocumentForm = ({ isOpen, onClose, onSubmit, editingDocument = null, candidates = [], clients = [] }) => {
  const [formData, setFormData] = useState(editingDocument || {
    title: '',
    type: 'resume',
    category: 'candidate',
    entityId: '',
    description: '',
    tags: '',
    expiryDate: '',
    confidential: false
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    let entityName = '';
    
    if (formData.category === 'candidate') {
      const candidate = candidates.find(c => c.id === formData.entityId);
      entityName = candidate ? `${candidate.firstName} ${candidate.lastName}` : '';
    } else if (formData.category === 'client') {
      const client = clients.find(c => c.id === formData.entityId);
      entityName = client ? client.name : '';
    }
    
    onSubmit({
      ...formData,
      id: editingDocument?.id || Date.now().toString(),
      entityName,
      tagsArray: formData.tags.split(',').map(tag => tag.trim()).filter(tag => tag),
      uploadDate: editingDocument?.uploadDate || new Date(),
      size: '0 KB', // Would be actual file size in real implementation
      status: 'uploaded',
      createdAt: editingDocument?.createdAt || new Date()
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <FormModal title={editingDocument ? "Edit Document" : "Upload Document"} isOpen={isOpen} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Document Title</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="Document title"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Document Type</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              required
            >
              <option value="resume">Resume</option>
              <option value="contract">Contract</option>
              <option value="i9">I-9 Form</option>
              <option value="w4">W-4 Form</option>
              <option value="background_check">Background Check</option>
              <option value="reference">Reference</option>
              <option value="certification">Certification</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Category</label>
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value, entityId: '' })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              required
            >
              <option value="candidate">Candidate</option>
              <option value="client">Client</option>
              <option value="company">Company</option>
            </select>
          </div>
        </div>

        {(formData.category === 'candidate' || formData.category === 'client') && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {formData.category === 'candidate' ? 'Candidate' : 'Client'}
            </label>
            <select
              value={formData.entityId}
              onChange={(e) => setFormData({ ...formData, entityId: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
              required
            >
              <option value="">Select {formData.category}</option>
              {formData.category === 'candidate' 
                ? candidates.map(candidate => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.firstName} {candidate.lastName}
                    </option>
                  ))
                : clients.map(client => (
                    <option key={client.id} value={client.id}>
                      {client.name}
                    </option>
                  ))
              }
            </select>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            rows="3"
            placeholder="Document description"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Tags (comma-separated)</label>
          <input
            type="text"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="senior, engineer, remote"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Expiry Date (optional)</label>
          <input
            type="date"
            value={formData.expiryDate}
            onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          />
        </div>

        <div className="flex items-center">
          <input
            type="checkbox"
            id="confidential"
            checked={formData.confidential}
            onChange={(e) => setFormData({ ...formData, confidential: e.target.checked })}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="confidential" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
            Mark as confidential
          </label>
        </div>

        <div className="flex justify-end space-x-3 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {editingDocument ? 'Update' : 'Upload'} Document
          </button>
        </div>
      </form>
    </FormModal>
  );
};

// Comprehensive ATS for Staffing Agency
export default function StaffingATS() {
  // Firebase services
  const [db, setDb] = useState(null);
  const [auth, setAuth] = useState(null);
  const [storage, setStorage] = useState(null);
  const [userId, setUserId] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  // Navigation and UI state
  const [activeModule, setActiveModule] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Data state
  const [jobs, setJobs] = useState([]);
  const [clients, setClients] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [placements, setPlacements] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [documents, setDocuments] = useState([]);

  // Form and modal state
  const [showJobForm, setShowJobForm] = useState(false);
  const [showClientForm, setShowClientForm] = useState(false);
  const [showCandidateForm, setShowCandidateForm] = useState(false);
  const [showPlacementForm, setShowPlacementForm] = useState(false);
  const [showInterviewForm, setShowInterviewForm] = useState(false);
  const [showTimesheetForm, setShowTimesheetForm] = useState(false);
  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [showDocumentForm, setShowDocumentForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  // Search and filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  // Initialize Firebase and load demo data
  useEffect(() => {
    const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
    const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
    const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

    // Skip Firebase for demo - use local storage instead
    console.log('ATS running in demo mode with local storage');
    setIsAuthReady(true);
    
    // Load data from localStorage if available, otherwise load demo data
    loadPersistedData();
  }, []);

  // Save data to localStorage whenever data changes
  useEffect(() => {
    if (isAuthReady) {
      const data = {
        jobs,
        clients,
        candidates,
        placements,
        interviews,
        timesheets,
        invoices,
        documents
      };
      localStorage.setItem('ats_data', JSON.stringify(data));
    }
  }, [jobs, clients, candidates, placements, interviews, timesheets, invoices, documents, isAuthReady]);

  const loadPersistedData = () => {
    try {
      const savedData = localStorage.getItem('ats_data');
      if (savedData) {
        const data = JSON.parse(savedData);
        
        // Parse dates properly for jobs
        const parsedJobs = (data.jobs || []).map(job => ({
          ...job,
          deadline: job.deadline ? new Date(job.deadline) : new Date(),
          createdAt: job.createdAt ? new Date(job.createdAt) : new Date()
        }));
        
        setJobs(parsedJobs);
        setClients(data.clients || []);
        setCandidates(data.candidates || []);
        setPlacements(data.placements || []);
        setInterviews(data.interviews || []);
        setTimesheets(data.timesheets || []);
        setInvoices(data.invoices || []);
        // Migrate old document structure to new structure
        const migratedDocuments = (data.documents || []).map(doc => {
          // If document has old structure, migrate it
          if (doc.title && !doc.name) {
            return {
              ...doc,
              name: doc.title,
              tags: doc.tagsArray || [],
              type: doc.type === 'resume' ? 'pdf' : doc.type,
              category: doc.category === 'candidate' ? 'resumes' : doc.category === 'client' ? 'contracts' : doc.category,
              uploadDate: typeof doc.uploadDate === 'string' ? doc.uploadDate.split('T')[0] : doc.uploadDate,
              size: typeof doc.size === 'string' ? parseInt(doc.size.replace(/[^\d]/g, '')) * 1024 : doc.size,
              status: doc.status === 'uploaded' ? 'active' : doc.status,
              uploadedBy: doc.uploadedBy || 'System'
            };
          }
          return doc;
        });
        
        setDocuments(migratedDocuments);
        
        // If no data exists, load demo data
        if (!parsedJobs.length && !(data.clients?.length)) {
          loadDemoData();
        } else if (!migratedDocuments.length) {
          // If other data exists but no documents, load just demo documents
          const demoDocuments = [
            {
              id: '1',
              name: 'Alice Johnson - Resume',
              type: 'pdf',
              category: 'resumes',
              entityId: '1',
              entityName: 'Alice Johnson',
              description: 'Senior Software Engineer Resume - Updated Dec 2024',
              tags: ['senior', 'engineer', 'react', 'nodejs'],
              uploadDate: '2024-12-01',
              size: 250880,
              status: 'active',
              uploadedBy: 'HR Manager',
              confidential: false,
              createdAt: new Date('2024-12-01')
            },
            {
              id: '2',
              name: 'TechCorp Master Service Agreement',
              type: 'pdf',
              category: 'contracts',
              entityId: '1',
              entityName: 'TechCorp Solutions',
              description: 'Master Service Agreement for staffing services',
              tags: ['contract', 'msa', 'legal'],
              uploadDate: '2024-11-15',
              expiryDate: '2025-11-15',
              size: 1258291,
              status: 'active',
              uploadedBy: 'Legal Team',
              confidential: true,
              createdAt: new Date('2024-11-15')
            },
            {
              id: '3',
              name: 'Bob Wilson - I-9 Verification',
              type: 'pdf',
              category: 'compliance',
              entityId: '2',
              entityName: 'Bob Wilson',
              description: 'Employment eligibility verification form',
              tags: ['compliance', 'i9', 'verification'],
              uploadDate: '2024-12-03',
              size: 159744,
              status: 'active',
              uploadedBy: 'HR Manager',
              confidential: true,
              createdAt: new Date('2024-12-03')
            },
            {
              id: '4',
              name: 'Healthcare Plus Contract Amendment',
              type: 'docx',
              category: 'contracts',
              entityId: '2',
              entityName: 'Healthcare Plus',
              description: 'Amendment to existing staffing contract',
              tags: ['amendment', 'contract', 'healthcare'],
              uploadDate: '2024-12-08',
              size: 524288,
              status: 'pending',
              uploadedBy: 'Account Manager',
              confidential: true,
              createdAt: new Date('2024-12-08')
            },
            {
              id: '5',
              name: 'Charlie Davis - Portfolio',
              type: 'pdf',
              category: 'resumes',
              entityId: '3',
              entityName: 'Charlie Davis',
              description: 'Data Science project portfolio and work samples',
              tags: ['portfolio', 'data-science', 'python'],
              uploadDate: '2024-12-11',
              size: 2097152,
              status: 'active',
              uploadedBy: 'Recruiter',
              confidential: false,
              createdAt: new Date('2024-12-11')
            }
          ];
          setDocuments(demoDocuments);
        }
      } else {
        loadDemoData();
      }
    } catch (error) {
      console.error('Error loading persisted data:', error);
      loadDemoData();
    }
  };
  
  // Handlers for managing data
  const createOrUpdate = (setter, itemData) => {
    setter(prevItems => {
      const itemExists = prevItems.some(item => item.id === itemData.id);
      if (itemExists) {
        return prevItems.map(item => item.id === itemData.id ? { ...itemData, updatedAt: new Date() } : item);
      } else {
        return [...prevItems, { ...itemData, id: itemData.id || Date.now().toString(), createdAt: new Date() }];
      }
    });
    setEditingItem(null);
  };

  const handleJobSubmit = (jobData) => {
    // Update client's active jobs count
    const updatedJobData = {
      ...jobData,
      candidatesApplied: jobData.candidatesApplied || 0,
      interviewsScheduled: jobData.interviewsScheduled || 0,
      deadline: jobData.deadline ? new Date(jobData.deadline) : new Date()
    };
    createOrUpdate(setJobs, updatedJobData);
    
    // Update client active jobs count
    if (jobData.clientId) {
      setClients(prevClients => 
        prevClients.map(client => 
          client.id === jobData.clientId 
            ? { ...client, activeJobs: (client.activeJobs || 0) + (jobData.id ? 0 : 1) }
            : client
        )
      );
    }
  };

  const handleClientSubmit = (clientData) => {
    const updatedClientData = {
      ...clientData,
      activeJobs: clientData.activeJobs || 0
    };
    createOrUpdate(setClients, updatedClientData);
  };

  const handleCandidateSubmit = (candidateData) => {
    const updatedCandidateData = {
      ...candidateData,
      appliedJobs: candidateData.appliedJobs || [],
      stage: candidateData.stage || 'new'
    };
    createOrUpdate(setCandidates, updatedCandidateData);
  };

  const handlePlacementSubmit = (placementData) => {
    createOrUpdate(setPlacements, placementData);
    
    // Update candidate stage to 'placed'
    if (placementData.candidateId) {
      setCandidates(prevCandidates =>
        prevCandidates.map(candidate =>
          candidate.id === placementData.candidateId
            ? { ...candidate, stage: 'placed' }
            : candidate
        )
      );
    }
    
    // Update job status if it's filled
    if (placementData.jobId) {
      setJobs(prevJobs =>
        prevJobs.map(job =>
          job.id === placementData.jobId
            ? { ...job, status: 'filled' }
            : job
        )
      );
    }
  };

  const handleInterviewSubmit = (interviewData) => {
    createOrUpdate(setInterviews, interviewData);
    
    // Update candidate stage to 'interview'
    if (interviewData.candidateId) {
      setCandidates(prevCandidates =>
        prevCandidates.map(candidate =>
          candidate.id === interviewData.candidateId
            ? { ...candidate, stage: 'interview' }
            : candidate
        )
      );
    }
    
    // Update job interviews scheduled count
    if (interviewData.jobId) {
      setJobs(prevJobs =>
        prevJobs.map(job =>
          job.id === interviewData.jobId
            ? { ...job, interviewsScheduled: (job.interviewsScheduled || 0) + 1 }
            : job
        )
      );
    }
  };

  const handleTimesheetSubmit = (timesheetData) => createOrUpdate(setTimesheets, timesheetData);
  const handleInvoiceSubmit = (invoiceData) => createOrUpdate(setInvoices, invoiceData);
  const handleDocumentSubmit = (documentData) => createOrUpdate(setDocuments, documentData);
  
  const handleItemDelete = (setter, id) => {
    setter(prevItems => prevItems.filter(item => item.id !== id));
  };
  
  const handleEdit = (item, formSetter) => {
    setEditingItem(item);
    formSetter(true);
  };

  // Reset all data to demo data
  const resetToDemo = () => {
    if (window.confirm('Are you sure you want to reset all data to demo data? This cannot be undone.')) {
      localStorage.removeItem('ats_data');
      loadDemoData();
    }
  };

  const loadDemoData = () => {
    const demoClients = [
      { id: '1', name: 'TechCorp Solutions', contact: 'John Smith', email: 'john@techcorp.com', phone: '(555) 123-4567', industry: 'Technology', status: 'active', activeJobs: 3, createdAt: new Date('2024-01-15') },
      { id: '2', name: 'Healthcare Plus', contact: 'Sarah Johnson', email: 'sarah@healthcareplus.com', phone: '(555) 987-6543', industry: 'Healthcare', status: 'active', activeJobs: 2, createdAt: new Date('2024-02-01') },
      { id: '3', name: 'Fintech Innovators', contact: 'Alex Chen', email: 'alex@fintech.com', phone: '(555) 555-1234', industry: 'Finance', status: 'inactive', activeJobs: 0, createdAt: new Date('2024-03-10') }
    ];

    const demoJobs = [
      { id: '1', title: 'Senior Software Engineer', client: 'TechCorp Solutions', clientId: '1', description: 'Experienced React/Node.js developer.', location: 'Remote', salary: '$90,000 - $120,000', type: 'Permanent', shift: 'Open/Flexible', jobDispatch: 'Full-stack development with React and Node.js', positionsAvailable: 2, status: 'active', priority: 'high', candidatesApplied: 15, interviewsScheduled: 5, createdAt: new Date('2024-12-01'), deadline: new Date('2025-01-15') },
      { id: '2', title: 'Registered Nurse', client: 'Healthcare Plus', clientId: '2', description: 'ICU experience required.', location: 'City Hospital', salary: '$70,000 - $85,000', type: 'Contract', shift: 'Third', jobDispatch: 'Night shift ICU nursing with critical care experience', positionsAvailable: 5, status: 'active', priority: 'urgent', candidatesApplied: 8, interviewsScheduled: 3, createdAt: new Date('2024-12-05'), deadline: new Date('2025-01-01') },
      { id: '3', title: 'Data Scientist', client: 'TechCorp Solutions', clientId: '1', description: 'Python, machine learning, and big data.', location: 'Hybrid', salary: '$110,000 - $140,000', type: 'Permanent', shift: 'First', jobDispatch: 'Data analysis and machine learning model development', positionsAvailable: 1, status: 'active', priority: 'medium', candidatesApplied: 10, interviewsScheduled: 2, createdAt: new Date('2024-12-10'), deadline: new Date('2025-01-20') }
    ];

    setClients(demoClients);
    setJobs(demoJobs);

    setCandidates([
      { id: '1', firstName: 'Alice', lastName: 'Johnson', email: 'alice@email.com', phone: '(555) 111-2222', status: 'active', source: 'LinkedIn', skills: ['React', 'Node.js', 'Python'], experience: '5 years', location: 'Remote', salary: '$95,000', appliedJobs: ['1'], stage: 'screening', createdAt: new Date('2024-12-01') },
      { id: '2', firstName: 'Bob', lastName: 'Wilson', email: 'bob@email.com', phone: '(555) 333-4444', status: 'active', source: 'Indeed', skills: ['Nursing', 'ICU', 'Critical Care'], experience: '8 years', location: 'City', salary: '$75,000', appliedJobs: ['2'], stage: 'interview', createdAt: new Date('2024-12-03') },
      { id: '3', firstName: 'Charlie', lastName: 'Davis', email: 'charlie@email.com', phone: '(555) 777-8888', status: 'active', source: 'Website', skills: ['Python', 'SQL', 'TensorFlow'], experience: '3 years', location: 'New York', salary: '$115,000', appliedJobs: ['3'], stage: 'new', createdAt: new Date('2024-12-11') }
    ]);

    setPlacements([
      { id: '1', candidate: 'Alice Johnson', candidateId: '1', job: 'Senior Software Engineer', jobId: '1', client: 'TechCorp Solutions', clientId: '1', startDate: '2024-12-15', salary: '$95,000', type: 'Permanent', status: 'active', billingRate: '$45/hour', createdAt: new Date('2024-12-10') }
    ]);

    setInterviews([
      { id: '1', candidate: 'Bob Wilson', candidateId: '2', job: 'Registered Nurse', jobId: '2', client: 'Healthcare Plus', clientId: '2', date: '2024-12-20', time: '10:00 AM', type: 'Phone Screen', status: 'scheduled', interviewer: 'Sarah Johnson', notes: '', createdAt: new Date('2024-12-15') },
      { id: '2', candidate: 'Charlie Davis', candidateId: '3', job: 'Data Scientist', jobId: '3', client: 'TechCorp Solutions', clientId: '1', date: '2024-12-22', time: '02:00 PM', type: 'Technical Interview', status: 'scheduled', interviewer: 'John Smith', notes: '', createdAt: new Date('2024-12-16') }
    ]);

    setTimesheets([
      { 
        id: '1', 
        contractor: 'Alice Johnson', 
        client: 'TechCorp Solutions', 
        placementId: '1',
        week: '2024-12-16', 
        hours: { mon: 8, tue: 8, wed: 8, thu: 8, fri: 8, sat: 0, sun: 0 }, 
        overtime: { mon: 0, tue: 0, wed: 0, thu: 0, fri: 0, sat: 0, sun: 0 },
        totalHours: 40,
        totalOvertime: 0,
        rate: 45, 
        overtimeRate: 67.5,
        totalAmount: 1800,
        status: 'submitted', 
        notes: 'Regular work week',
        createdAt: new Date('2024-12-16') 
      },
      { 
        id: '2', 
        contractor: 'Alice Johnson', 
        client: 'TechCorp Solutions', 
        placementId: '1',
        week: '2024-12-09', 
        hours: { mon: 8, tue: 8, wed: 8, thu: 8, fri: 6, sat: 0, sun: 0 }, 
        overtime: { mon: 0, tue: 0, wed: 2, thu: 0, fri: 0, sat: 4, sun: 0 },
        totalHours: 38,
        totalOvertime: 6,
        rate: 45, 
        overtimeRate: 67.5,
        totalAmount: 2115,
        status: 'approved', 
        notes: 'Project deadline week',
        createdAt: new Date('2024-12-09') 
      }
    ]);

    setInvoices([
      { 
        id: '1', 
        number: 'INV-2024-001', 
        client: 'TechCorp Solutions', 
        clientId: '1',
        date: '2024-12-15', 
        dueDate: '2024-12-30',
        lineItems: [
          { description: 'Software Development Services - Week 1', quantity: 40, rate: 45, amount: 1800 },
          { description: 'Software Development Services - Week 2', quantity: 38, rate: 45, amount: 1710 },
          { description: 'Overtime Hours', quantity: 6, rate: 67.5, amount: 405 }
        ],
        subtotal: 3915,
        taxRate: 8.25,
        tax: 323.09,
        amount: 4238.09, 
        status: 'outstanding',
        notes: 'Payment due within 15 days',
        createdAt: new Date('2024-12-15') 
      },
      { 
        id: '2', 
        number: 'INV-2024-002', 
        client: 'Healthcare Plus', 
        clientId: '2',
        date: '2024-12-01', 
        dueDate: '2024-12-15',
        lineItems: [
          { description: 'Nursing Placement Fee', quantity: 1, rate: 6200, amount: 6200 }
        ],
        subtotal: 6200,
        taxRate: 0,
        tax: 0,
        amount: 6200, 
        status: 'overdue',
        notes: 'Placement fee for registered nurse position',
        createdAt: new Date('2024-12-01') 
      }
    ]);

    setDocuments([
      {
        id: '1',
        name: 'Alice Johnson - Resume',
        type: 'pdf',
        category: 'resumes',
        entityId: '1',
        entityName: 'Alice Johnson',
        description: 'Senior Software Engineer Resume - Updated Dec 2024',
        tags: ['senior', 'engineer', 'react', 'nodejs'],
        uploadDate: '2024-12-01',
        size: 250880, // 245 KB in bytes
        status: 'active',
        uploadedBy: 'HR Manager',
        confidential: false,
        createdAt: new Date('2024-12-01')
      },
      {
        id: '2',
        name: 'TechCorp Master Service Agreement',
        type: 'pdf',
        category: 'contracts',
        entityId: '1',
        entityName: 'TechCorp Solutions',
        description: 'Master Service Agreement for staffing services',
        tags: ['contract', 'msa', 'legal'],
        uploadDate: '2024-11-15',
        expiryDate: '2025-11-15',
        size: 1258291, // 1.2 MB in bytes
        status: 'active',
        uploadedBy: 'Legal Team',
        confidential: true,
        createdAt: new Date('2024-11-15')
      },
      {
        id: '3',
        name: 'Bob Wilson - I-9 Verification',
        type: 'pdf',
        category: 'compliance',
        entityId: '2',
        entityName: 'Bob Wilson',
        description: 'Employment eligibility verification form',
        tags: ['compliance', 'i9', 'verification'],
        uploadDate: '2024-12-03',
        size: 159744, // 156 KB in bytes
        status: 'active',
        uploadedBy: 'HR Manager',
        confidential: true,
        createdAt: new Date('2024-12-03')
      },
      {
        id: '4',
        name: 'Healthcare Plus Contract Amendment',
        type: 'docx',
        category: 'contracts',
        entityId: '2',
        entityName: 'Healthcare Plus',
        description: 'Amendment to existing staffing contract',
        tags: ['amendment', 'contract', 'healthcare'],
        uploadDate: '2024-12-08',
        size: 524288, // 512 KB in bytes
        status: 'pending',
        uploadedBy: 'Account Manager',
        confidential: true,
        createdAt: new Date('2024-12-08')
      },
      {
        id: '5',
        name: 'Charlie Davis - Portfolio',
        type: 'pdf',
        category: 'resumes',
        entityId: '3',
        entityName: 'Charlie Davis',
        description: 'Data Science project portfolio and work samples',
        tags: ['portfolio', 'data-science', 'python'],
        uploadDate: '2024-12-11',
        size: 2097152, // 2 MB in bytes
        status: 'active',
        uploadedBy: 'Recruiter',
        confidential: false,
        createdAt: new Date('2024-12-11')
      }
    ]);
  };

  // Navigation items
  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'jobs', label: 'Job Orders', icon: '💼' },
    { id: 'clients', label: 'Clients', icon: '🏢' },
    { id: 'candidates', label: 'Candidates', icon: '👥' },
    { id: 'placements', label: 'Placements', icon: '🎯' },
    { id: 'interviews', label: 'Interviews', icon: '🗓️' },
    { id: 'timesheets', label: 'Timesheets', icon: '⏰' },
    { id: 'invoicing', label: 'Invoicing', icon: '💰' },
    { id: 'reports', label: 'Reports', icon: '📈' },
    { id: 'documents', label: 'Documents', icon: '📁' }
  ];

  // Dashboard Component
  const Dashboard = () => (
    <div className="space-y-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Staffing Agency Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-300">
          Complete overview of your staffing operations
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Active Jobs</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{jobs.filter(j => j.status === 'active').length}</p>
            </div>
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full">
              <span className="text-2xl">💼</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Active Clients</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{clients.filter(c => c.status === 'active').length}</p>
            </div>
            <div className="p-3 bg-green-100 dark:bg-green-900 rounded-full">
              <span className="text-2xl">🏢</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Candidates</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{candidates.length}</p>
            </div>
            <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-full">
              <span className="text-2xl">👥</span>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Active Placements</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{placements.filter(p => p.status === 'active').length}</p>
            </div>
            <div className="p-3 bg-orange-100 dark:bg-orange-900 rounded-full">
              <span className="text-2xl">🎯</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Jobs */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Job Orders</h3>
          <div className="space-y-4">
            {jobs.slice(0, 3).map(job => (
              <div key={job.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{job.title}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{job.client}</p>
                </div>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  job.priority === 'urgent' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' :
                  job.priority === 'high' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300' :
                  'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
                }`}>
                  {job.priority}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Candidates */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Candidates</h3>
          <div className="space-y-4">
            {candidates.slice(0, 3).map(candidate => (
              <div key={candidate.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded">
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{candidate.firstName} {candidate.lastName}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{candidate.skills.slice(0, 2).join(', ')}</p>
                </div>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  candidate.stage === 'placed' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
                  candidate.stage === 'interview' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300' :
                  'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-300'
                }`}>
                  {candidate.stage}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Upcoming Interviews */}
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Upcoming Interviews</h3>
        <div className="space-y-3">
          {interviews.filter(i => i.status === 'scheduled').map(interview => (
            <div key={interview.id} className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex items-center space-x-4">
                <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-full">
                  <span className="text-blue-600 dark:text-blue-400">🗓️</span>
                </div>
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">{interview.candidate}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{interview.job} - {interview.type}</p>
                  <p className="text-sm text-blue-600 dark:text-blue-400">{interview.date} at {interview.time}</p>
                </div>
              </div>
              <button onClick={() => handleEdit(interview, setShowInterviewForm)} className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
                View Details
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // Jobs Module
  const JobsModule = () => {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Job Orders ({jobs.length})</h1>
            <p className="text-gray-600 dark:text-gray-300">Manage client job requirements</p>
          </div>
          <button 
            onClick={() => setShowJobForm(true)}
            className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            + New Job Order
          </button>
        </div>

      {/* Search and Filter */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex space-x-4">
          <input
            type="text"
            placeholder="Search jobs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="filled">Filled</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Jobs List */}
      <div className="bg-gray-50 dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-6">
            {jobs
              .filter(job => 
                (statusFilter === 'all' || job.status === statusFilter) &&
                (searchTerm === '' || job.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                 job.client.toLowerCase().includes(searchTerm.toLowerCase()))
              )
              .map(job => (
                <div key={job.id} className="border-2 border-gray-200 dark:border-gray-600 rounded-xl p-6 mb-4 bg-white dark:bg-gray-800 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{job.title}</h3>
                        {(job.positionsAvailable || 1) > 1 && (
                          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300">
                            {job.positionsAvailable} openings
                          </span>
                        )}
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          job.priority === 'urgent' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' :
                          job.priority === 'high' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300' :
                          'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
                        }`}>
                          {job.priority}
                        </span>
                      </div>
                      <p className="text-gray-600 dark:text-gray-400 mb-2">{job.client}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-500 mb-3">{job.description}</p>
                      <div className="grid grid-cols-2 md:grid-cols-6 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Location:</span>
                          <p className="font-medium text-gray-900 dark:text-white">{job.location}</p>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Salary:</span>
                          <p className="font-medium text-gray-900 dark:text-white">{job.salary}</p>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Type:</span>
                          <p className="font-medium text-gray-900 dark:text-white">{job.type}</p>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Shift:</span>
                          <p className="font-medium text-gray-900 dark:text-white">{job.shift || 'Open/Flexible'}</p>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Positions:</span>
                          <p className="font-medium text-gray-900 dark:text-white">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              (job.positionsAvailable || 1) > 1 
                                ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300' 
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                            }`}>
                              {job.positionsAvailable || 1} {(job.positionsAvailable || 1) === 1 ? 'position' : 'positions'}
                            </span>
                          </p>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Deadline:</span>
                          <p className="font-medium text-gray-900 dark:text-white">
                            {job.deadline instanceof Date ? job.deadline.toLocaleDateString() : 
                             job.deadline ? new Date(job.deadline).toLocaleDateString() : 'No deadline'}
                          </p>
                        </div>
                      </div>
                      
                      {job.jobDispatch && (
                        <div className="mt-3 text-sm">
                          <span className="text-gray-500 dark:text-gray-400">Job Dispatch:</span>
                          <p className="text-gray-700 dark:text-gray-300 mt-1">{job.jobDispatch}</p>
                        </div>
                      )}
                    </div>
                    <div className="ml-4 text-right">
                      <span className={`px-3 py-1 rounded-full text-sm ${
                        job.status === 'active' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
                        job.status === 'filled' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300' :
                        'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-300'
                      }`}>
                        {job.status}
                      </span>
                      <div className="mt-3 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                        <p>{job.candidatesApplied} candidates</p>
                        <p>{job.interviewsScheduled} interviews</p>
                      </div>
                      <div className="mt-3 space-x-2">
                        <button
                          onClick={() => handleEdit(job, setShowJobForm)}
                          className="btn-override px-2 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleItemDelete(setJobs, job.id)}
                          className="btn-override px-2 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors focus:bg-red-700 active:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            
            {jobs
              .filter(job => 
                (statusFilter === 'all' || job.status === statusFilter) &&
                (searchTerm === '' || job.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                 job.client.toLowerCase().includes(searchTerm.toLowerCase()))
              ).length === 0 && (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">💼</div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No job orders found</h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    {searchTerm || statusFilter !== 'all' 
                      ? 'Try adjusting your search or filters' 
                      : 'Create your first job order to get started'
                    }
                  </p>
                  <button
                    onClick={() => setShowJobForm(true)}
                    className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    + Create Job Order
                  </button>
                </div>
              )}
          </div>
        </div>
      </div>

      <JobForm
        isOpen={showJobForm}
        onClose={() => {
          setShowJobForm(false);
          setEditingItem(null);
        }}
        onSubmit={handleJobSubmit}
        editingJob={editingItem}
        clients={clients}
      />
    </div>
    );
  };

  // Clients Module
  const ClientsModule = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Client Management</h1>
          <p className="text-gray-600 dark:text-gray-300">Manage your client relationships</p>
        </div>
        <button 
          onClick={() => setShowClientForm(true)}
          className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          + New Client
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <input
          type="text"
          placeholder="Search clients..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
        />
      </div>

      {/* Clients Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {clients
          .filter(client => 
            searchTerm === '' || 
            client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            client.contact.toLowerCase().includes(searchTerm.toLowerCase()) ||
            client.industry.toLowerCase().includes(searchTerm.toLowerCase())
          )
          .map(client => (
            <div key={client.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{client.name}</h3>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  client.status === 'active' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
                  'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-300'
                }`}>
                  {client.status}
                </span>
              </div>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Contact:</span>
                  <p className="font-medium text-gray-900 dark:text-white">{client.contact}</p>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Email:</span>
                  <p className="font-medium text-gray-900 dark:text-white">{client.email}</p>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Phone:</span>
                  <p className="font-medium text-gray-900 dark:text-white">{client.phone}</p>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Industry:</span>
                  <p className="font-medium text-gray-900 dark:text-white">{client.industry}</p>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Active Jobs:</span>
                  <p className="font-medium text-gray-900 dark:text-white">{client.activeJobs}</p>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600 flex space-x-2">
                <button
                  onClick={() => handleEdit(client, setShowClientForm)}
                  className="flex-1 btn-override px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleItemDelete(setClients, client.id)}
                  className="btn-override px-3 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors focus:bg-red-700 active:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
      </div>

      <ClientForm
        isOpen={showClientForm}
        onClose={() => {
          setShowClientForm(false);
          setEditingItem(null);
        }}
        onSubmit={handleClientSubmit}
        editingClient={editingItem}
      />
    </div>
  );

  // Candidates Module
  const CandidatesModule = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Candidate Pipeline</h1>
          <p className="text-gray-600 dark:text-gray-300">Track and manage your talent pool</p>
        </div>
        <button 
          onClick={() => setShowCandidateForm(true)}
          className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          + Add Candidate
        </button>
      </div>

      {/* Search and Filter */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex space-x-4">
          <input
            type="text"
            placeholder="Search candidates..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          >
            <option value="all">All Stages</option>
            <option value="new">New</option>
            <option value="screening">Screening</option>
            <option value="interview">Interview</option>
            <option value="placed">Placed</option>
          </select>
        </div>
      </div>

      {/* Candidates List */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {candidates
              .filter(candidate => 
                (statusFilter === 'all' || candidate.stage === statusFilter) &&
                (searchTerm === '' || 
                 candidate.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                 candidate.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                 candidate.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                 candidate.skills.some(skill => skill.toLowerCase().includes(searchTerm.toLowerCase()))
                )
              )
              .map(candidate => (
                <div key={candidate.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {candidate.firstName} {candidate.lastName}
                        </h3>
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          candidate.stage === 'placed' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
                          candidate.stage === 'interview' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300' :
                          candidate.stage === 'screening' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300' :
                          'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-300'
                        }`}>
                          {candidate.stage}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Email:</span>
                          <p className="font-medium text-gray-900 dark:text-white">{candidate.email}</p>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Phone:</span>
                          <p className="font-medium text-gray-900 dark:text-white">{candidate.phone}</p>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Experience:</span>
                          <p className="font-medium text-gray-900 dark:text-white">{candidate.experience}</p>
                        </div>
                        <div>
                          <span className="text-gray-500 dark:text-gray-400">Location:</span>
                          <p className="font-medium text-gray-900 dark:text-white">{candidate.location}</p>
                        </div>
                      </div>
                      <div className="mt-3">
                        <span className="text-gray-500 dark:text-gray-400 text-sm">Skills:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {candidate.skills.map((skill, index) => (
                            <span key={index} className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 text-xs rounded">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="ml-4 text-right">
                      <span className={`px-3 py-1 rounded-full text-sm ${
                        candidate.status === 'active' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
                        'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-300'
                      }`}>
                        {candidate.status}
                      </span>
                      <div className="mt-3 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                        <p>Source: {candidate.source}</p>
                        <p>Salary: {candidate.salary}</p>
                      </div>
                      <div className="mt-3 space-x-2">
                        <button
                          onClick={() => handleEdit(candidate, setShowCandidateForm)}
                          className="btn-override px-2 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleItemDelete(setCandidates, candidate.id)}
                          className="btn-override px-2 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors focus:bg-red-700 active:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
      <CandidateForm
        isOpen={showCandidateForm}
        onClose={() => {
          setShowCandidateForm(false);
          setEditingItem(null);
        }}
        onSubmit={handleCandidateSubmit}
        editingCandidate={editingItem}
        jobs={jobs}
      />
    </div>
  );

  // Placements Module
  const PlacementsModule = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Active Placements</h1>
          <p className="text-gray-600 dark:text-gray-300">Monitor placed candidates and billing</p>
        </div>
        <button 
          onClick={() => setShowPlacementForm(true)}
          className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          + New Placement
        </button>
      </div>

      {/* Placements List */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <div className="space-y-4">
            {placements.map(placement => (
              <div key={placement.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{placement.candidate}</h3>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        placement.status === 'active' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
                        placement.status === 'ended' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' :
                        'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-300'
                      }`}>
                        {placement.status}
                      </span>
                    </div>
                    <p className="text-gray-600 dark:text-gray-400 mb-2">{placement.job} at {placement.client}</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Start Date:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{placement.startDate}</p>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Salary:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{placement.salary}</p>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Type:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{placement.type}</p>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Billing Rate:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{placement.billingRate}</p>
                      </div>
                    </div>
                  </div>
                  <div className="ml-4">
                    <button onClick={() => handleEdit(placement, setShowPlacementForm)} className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <PlacementForm
        isOpen={showPlacementForm}
        onClose={() => {
          setShowPlacementForm(false);
          setEditingItem(null);
        }}
        onSubmit={handlePlacementSubmit}
        editingPlacement={editingItem}
        candidates={candidates}
        jobs={jobs}
        clients={clients}
      />
    </div>
  );

  // Interviews Module
  const InterviewsModule = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Interview Schedule</h1>
          <p className="text-gray-600 dark:text-gray-300">Manage candidate interviews</p>
        </div>
        <button 
          onClick={() => setShowInterviewForm(true)}
          className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          + Schedule Interview
        </button>
      </div>

      {/* Calendar View */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Upcoming Interviews</h3>
        <div className="space-y-4">
          {interviews.map(interview => (
            <div key={interview.id} className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex items-center space-x-4">
                <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-full">
                  <span className="text-blue-600 dark:text-blue-400">🗓️</span>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white">{interview.candidate}</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{interview.job}</p>
                  <p className="text-sm text-blue-600 dark:text-blue-400">{interview.date} at {interview.time} - {interview.type}</p>
                </div>
              </div>
              <div className="text-right">
                <span className={`px-2 py-1 text-xs rounded-full ${
                  interview.status === 'scheduled' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300' :
                  interview.status === 'completed' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
                  'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-300'
                }`}>
                  {interview.status}
                </span>
                <div className="mt-2">
                  <button onClick={() => handleEdit(interview, setShowInterviewForm)} className="btn-override px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
                    Edit
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <InterviewForm
        isOpen={showInterviewForm}
        onClose={() => {
          setShowInterviewForm(false);
          setEditingItem(null);
        }}
        onSubmit={handleInterviewSubmit}
        editingInterview={editingItem}
        candidates={candidates}
        jobs={jobs}
      />
    </div>
  );

  // Timesheets Module
  const TimesheetsModule = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Timesheet Management</h1>
          <p className="text-gray-600 dark:text-gray-300">Track contractor hours and billing</p>
        </div>
        <button 
          onClick={() => setShowTimesheetForm(true)}
          className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          + New Timesheet
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full mr-4">
              <span className="text-blue-600 dark:text-blue-400 text-xl">⏰</span>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Hours</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {timesheets.reduce((sum, t) => sum + (t.totalHours || 0), 0)}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 dark:bg-green-900 rounded-full mr-4">
              <span className="text-green-600 dark:text-green-400 text-xl">💰</span>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                ${timesheets.reduce((sum, t) => sum + (t.totalAmount || 0), 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-3 bg-yellow-100 dark:bg-yellow-900 rounded-full mr-4">
              <span className="text-yellow-600 dark:text-yellow-400 text-xl">📋</span>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Pending</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {timesheets.filter(t => t.status === 'submitted').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-full mr-4">
              <span className="text-purple-600 dark:text-purple-400 text-xl">✅</span>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Approved</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {timesheets.filter(t => t.status === 'approved').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Timesheets */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Timesheet Details</h3>
          <div className="space-y-4">
            {timesheets.map(timesheet => (
              <div key={timesheet.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <h4 className="text-lg font-medium text-gray-900 dark:text-white">
                        {timesheet.contractor}
                      </h4>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        timesheet.status === 'approved' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
                        timesheet.status === 'submitted' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300' :
                        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
                      }`}>
                        {timesheet.status}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-3">
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Client:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{timesheet.client}</p>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Week:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{timesheet.week}</p>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Regular Hours:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{timesheet.totalHours}</p>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Overtime:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{timesheet.totalOvertime || 0}</p>
                      </div>
                    </div>

                    {/* Daily Hours Breakdown */}
                    <div className="mb-3">
                      <span className="text-gray-500 dark:text-gray-400 text-sm">Daily Hours:</span>
                      <div className="grid grid-cols-7 gap-2 mt-1">
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => {
                          const dayKey = day.toLowerCase().slice(0, 3);
                          const regular = timesheet.hours[dayKey] || 0;
                          const overtime = timesheet.overtime?.[dayKey] || 0;
                          return (
                            <div key={day} className="text-center">
                              <div className="text-xs text-gray-500 dark:text-gray-400">{day}</div>
                              <div className="text-sm font-medium text-gray-900 dark:text-white">
                                {regular}{overtime > 0 && <span className="text-orange-600">+{overtime}</span>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {timesheet.notes && (
                      <div className="mb-3">
                        <span className="text-gray-500 dark:text-gray-400 text-sm">Notes:</span>
                        <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{timesheet.notes}</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="ml-4 text-right">
                    <div className="mb-3">
                      <span className="text-gray-500 dark:text-gray-400 text-sm">Total Amount</span>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">
                        ${timesheet.totalAmount?.toLocaleString() || '0'}
                      </p>
                    </div>
                    <div className="space-x-2">
                      <button
                        onClick={() => handleEdit(timesheet, setShowTimesheetForm)}
                        className="btn-override px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleItemDelete(setTimesheets, timesheet.id)}
                        className="btn-override px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors focus:bg-red-700 active:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <TimesheetForm
        isOpen={showTimesheetForm}
        onClose={() => {
          setShowTimesheetForm(false);
          setEditingItem(null);
        }}
        onSubmit={handleTimesheetSubmit}
        editingTimesheet={editingItem}
        placements={placements}
      />
    </div>
  );

  // Invoicing Module
  const InvoicingModule = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Invoicing & Billing</h1>
          <p className="text-gray-600 dark:text-gray-300">Generate and track client invoices</p>
        </div>
        <button 
          onClick={() => setShowInvoiceForm(true)}
          className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          + Create Invoice
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 dark:bg-green-900 rounded-full mr-4">
              <span className="text-green-600 dark:text-green-400 text-xl">💰</span>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                ${invoices.reduce((sum, inv) => sum + (inv.amount || 0), 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full mr-4">
              <span className="text-blue-600 dark:text-blue-400 text-xl">📋</span>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Outstanding</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                ${invoices.filter(inv => inv.status === 'outstanding').reduce((sum, inv) => sum + (inv.amount || 0), 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-3 bg-red-100 dark:bg-red-900 rounded-full mr-4">
              <span className="text-red-600 dark:text-red-400 text-xl">⚠️</span>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Overdue</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                ${invoices.filter(inv => inv.status === 'overdue').reduce((sum, inv) => sum + (inv.amount || 0), 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-full mr-4">
              <span className="text-purple-600 dark:text-purple-400 text-xl">📊</span>
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Avg Invoice</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                ${invoices.length > 0 ? Math.round(invoices.reduce((sum, inv) => sum + (inv.amount || 0), 0) / invoices.length).toLocaleString() : '0'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Invoices */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Invoice Details</h3>
          <div className="space-y-4">
            {invoices.map(invoice => (
              <div key={invoice.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <h4 className="text-lg font-medium text-gray-900 dark:text-white">
                        {invoice.number}
                      </h4>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        invoice.status === 'paid' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
                        invoice.status === 'overdue' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' :
                        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
                      }`}>
                        {invoice.status}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-3">
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Client:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{invoice.client}</p>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Date:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{invoice.date}</p>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Due Date:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{invoice.dueDate}</p>
                      </div>
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Items:</span>
                        <p className="font-medium text-gray-900 dark:text-white">{invoice.lineItems?.length || 0}</p>
                      </div>
                    </div>

                    {/* Line Items Summary */}
                    {invoice.lineItems && invoice.lineItems.length > 0 && (
                      <div className="mb-3">
                        <span className="text-gray-500 dark:text-gray-400 text-sm">Services:</span>
                        <div className="mt-1 space-y-1">
                          {invoice.lineItems.slice(0, 3).map((item, index) => (
                            <div key={index} className="text-sm text-gray-700 dark:text-gray-300">
                              {item.description} - ${item.amount?.toLocaleString()}
                            </div>
                          ))}
                          {invoice.lineItems.length > 3 && (
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              +{invoice.lineItems.length - 3} more items
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {invoice.notes && (
                      <div className="mb-3">
                        <span className="text-gray-500 dark:text-gray-400 text-sm">Notes:</span>
                        <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{invoice.notes}</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="ml-4 text-right">
                    <div className="mb-3">
                      <span className="text-gray-500 dark:text-gray-400 text-sm">Total Amount</span>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">
                        ${invoice.amount?.toLocaleString() || '0'}
                      </p>
                      {invoice.tax > 0 && (
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          Incl. ${invoice.tax?.toFixed(2)} tax
                        </p>
                      )}
                    </div>
                    <div className="space-x-2">
                      <button
                        onClick={() => handleEdit(invoice, setShowInvoiceForm)}
                        className="btn-override px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleItemDelete(setInvoices, invoice.id)}
                        className="btn-override px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors focus:bg-red-700 active:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <InvoiceForm
        isOpen={showInvoiceForm}
        onClose={() => {
          setShowInvoiceForm(false);
          setEditingItem(null);
        }}
        onSubmit={handleInvoiceSubmit}
        editingInvoice={editingItem}
        clients={clients}
        timesheets={timesheets}
      />
    </div>
  );

  // Reports Module
  const ReportsModule = () => {
    // Calculate various metrics
    const totalRevenue = invoices.reduce((sum, i) => sum + (i.amount || 0), 0);
    const paidRevenue = invoices.filter(i => i.status === 'paid').reduce((sum, i) => sum + (i.amount || 0), 0);
    const outstandingRevenue = invoices.filter(i => i.status === 'outstanding').reduce((sum, i) => sum + (i.amount || 0), 0);
    const overdueRevenue = invoices.filter(i => i.status === 'overdue').reduce((sum, i) => sum + (i.amount || 0), 0);
    
    const totalHours = timesheets.reduce((sum, t) => sum + (t.totalHours || 0), 0);
    const totalOvertimeHours = timesheets.reduce((sum, t) => sum + (t.totalOvertime || 0), 0);
    
    const activeJobs = jobs.filter(j => j.status === 'active').length;
    const filledJobs = jobs.filter(j => j.status === 'filled').length;
    const jobFillRate = jobs.length > 0 ? ((filledJobs / jobs.length) * 100).toFixed(1) : 0;
    
    const candidatesByStage = {
      new: candidates.filter(c => c.stage === 'new').length,
      screening: candidates.filter(c => c.stage === 'screening').length,
      interview: candidates.filter(c => c.stage === 'interview').length,
      placed: candidates.filter(c => c.stage === 'placed').length
    };

    return (
      <div className="space-y-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Analytics & Reports</h1>
          <p className="text-gray-600 dark:text-gray-300">Comprehensive business intelligence and performance metrics</p>
        </div>

        {/* Key Performance Indicators */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 dark:bg-green-900 rounded-full mr-4">
                <span className="text-green-600 dark:text-green-400 text-xl">💰</span>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Total Revenue</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">${totalRevenue.toLocaleString()}</p>
                <p className="text-xs text-green-600 dark:text-green-400">
                  ${paidRevenue.toLocaleString()} collected
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-full mr-4">
                <span className="text-blue-600 dark:text-blue-400 text-xl">🎯</span>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Job Fill Rate</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{jobFillRate}%</p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  {filledJobs} of {jobs.length} jobs
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-full mr-4">
                <span className="text-purple-600 dark:text-purple-400 text-xl">👥</span>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Active Placements</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{placements.filter(p => p.status === 'active').length}</p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  {placements.length} total
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
              <div className="p-3 bg-orange-100 dark:bg-orange-900 rounded-full mr-4">
                <span className="text-orange-600 dark:text-orange-400 text-xl">⏰</span>
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Total Hours</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalHours.toLocaleString()}</p>
                <p className="text-xs text-orange-600 dark:text-orange-400">
                  +{totalOvertimeHours} overtime
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Financial Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Revenue Breakdown</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Paid Invoices</span>
                <span className="font-medium text-green-600 dark:text-green-400">${paidRevenue.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Outstanding</span>
                <span className="font-medium text-yellow-600 dark:text-yellow-400">${outstandingRevenue.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Overdue</span>
                <span className="font-medium text-red-600 dark:text-red-400">${overdueRevenue.toLocaleString()}</span>
              </div>
              <div className="border-t border-gray-200 dark:border-gray-600 pt-4">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-gray-900 dark:text-white">Total Revenue</span>
                  <span className="font-bold text-gray-900 dark:text-white">${totalRevenue.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Candidate Pipeline</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">New Candidates</span>
                <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-sm font-medium">{candidatesByStage.new}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">In Screening</span>
                <span className="px-2 py-1 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-300 rounded text-sm font-medium">{candidatesByStage.screening}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Interviewing</span>
                <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 rounded text-sm font-medium">{candidatesByStage.interview}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Placed</span>
                <span className="px-2 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-300 rounded text-sm font-medium">{candidatesByStage.placed}</span>
              </div>
              <div className="border-t border-gray-200 dark:border-gray-600 pt-4">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-gray-900 dark:text-white">Total Candidates</span>
                  <span className="font-bold text-gray-900 dark:text-white">{candidates.length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Operational Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Job Orders</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Active Jobs</span>
                <span className="font-medium text-green-600 dark:text-green-400">{activeJobs}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Filled Jobs</span>
                <span className="font-medium text-blue-600 dark:text-blue-400">{filledJobs}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Total Applications</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {jobs.reduce((sum, j) => sum + (j.candidatesApplied || 0), 0)}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Client Activity</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Active Clients</span>
                <span className="font-medium text-green-600 dark:text-green-400">
                  {clients.filter(c => c.status === 'active').length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Total Clients</span>
                <span className="font-medium text-gray-900 dark:text-white">{clients.length}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Avg Jobs per Client</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {clients.length > 0 ? (jobs.length / clients.length).toFixed(1) : '0'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Interview Activity</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Scheduled</span>
                <span className="font-medium text-blue-600 dark:text-blue-400">
                  {interviews.filter(i => i.status === 'scheduled').length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Completed</span>
                <span className="font-medium text-green-600 dark:text-green-400">
                  {interviews.filter(i => i.status === 'completed').length}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Total Interviews</span>
                <span className="font-medium text-gray-900 dark:text-white">{interviews.length}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity Summary */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Performance Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">{jobFillRate}%</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Job Fill Rate</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {candidates.length > 0 ? Math.round((candidatesByStage.placed / candidates.length) * 100) : 0}%
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Placement Rate</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                ${totalRevenue > 0 ? Math.round(totalRevenue / Math.max(placements.length, 1)).toLocaleString() : '0'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Avg Revenue per Placement</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                {timesheets.length > 0 ? Math.round(totalHours / timesheets.length) : 0}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">Avg Hours per Timesheet</div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Documents Module
  const DocumentsModule = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [selectedDocument, setSelectedDocument] = useState(null);
    const [showForm, setShowForm] = useState(false);

    const categories = [
      'contracts', 'resumes', 'legal', 'compliance', 'reports', 
      'invoices', 'timesheets', 'correspondence', 'marketing', 'hr'
    ];

    const filteredDocuments = documents.filter(doc => {
      if (!doc || !doc.name) return false;
      
      const matchesSearch = doc.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           doc.description?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = !selectedCategory || doc.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });

    const documentsByCategory = categories.reduce((acc, category) => {
      acc[category] = documents.filter(doc => doc && doc.category === category).length;
      return acc;
    }, {});

    const getFileIcon = (type) => {
      switch(type) {
        case 'pdf': return '📄';
        case 'doc':
        case 'docx': return '📝';
        case 'xls':
        case 'xlsx': return '📊';
        case 'img':
        case 'jpg':
        case 'png': return '🖼️';
        default: return '📁';
      }
    };

    const getStatusColor = (status) => {
      switch(status) {
        case 'active': return 'text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900';
        case 'expired': return 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900';
        case 'pending': return 'text-yellow-600 dark:text-yellow-400 bg-yellow-100 dark:bg-yellow-900';
        case 'archived': return 'text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700';
        default: return 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900';
      }
    };

    const formatFileSize = (bytes) => {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const handleAddDocument = (documentData) => {
      const newDocument = {
        id: Date.now(),
        ...documentData,
        uploadDate: new Date().toISOString().split('T')[0],
        uploadedBy: 'Current User'
      };
      
      setDocuments(prev => [...prev, newDocument]);
      setShowForm(false);
    };

    const handleDeleteDocument = (id) => {
      if (window.confirm('Are you sure you want to delete this document?')) {
        setDocuments(prev => prev.filter(doc => doc.id !== id));
        setSelectedDocument(null);
      }
    };

    const DocumentDetailView = ({ document, onClose }) => (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{document.name}</h2>
                <p className="text-gray-600 dark:text-gray-400">{document.description}</p>
              </div>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Document Information</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Category:</span>
                    <span className="font-medium capitalize">{document.category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Type:</span>
                    <span className="font-medium">{getFileIcon(document.type)} {document.type.toUpperCase()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Size:</span>
                    <span className="font-medium">{formatFileSize(document.size)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Status:</span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(document.status)}`}>
                      {document.status}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Metadata</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Uploaded:</span>
                    <span className="font-medium">{document.uploadDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">By:</span>
                    <span className="font-medium">{document.uploadedBy}</span>
                  </div>
                  {document.expiryDate && (
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Expires:</span>
                      <span className="font-medium">{document.expiryDate}</span>
                    </div>
                  )}
                  {document.relatedTo && (
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Related to:</span>
                      <span className="font-medium">{document.relatedTo}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {document.tags && document.tags.length > 0 && (
              <div className="mt-6">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {document.tags.map((tag, index) => (
                    <span key={index} className="px-2 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 rounded text-xs">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 flex space-x-3">
              <button className="btn-override px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
                Download
              </button>
              <button className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700">
                Share
              </button>
              <button 
                onClick={() => handleDeleteDocument(document.id)}
                className="btn-override px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 focus:bg-red-700 active:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    );

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Document Management</h1>
            <p className="text-gray-600 dark:text-gray-300">Organize, search, and manage all documents ({documents.length} total)</p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="btn-override px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Upload Document
          </button>
        </div>

        {/* Category Overview */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {categories.map(category => (
            <div 
              key={category}
              onClick={() => setSelectedCategory(selectedCategory === category ? '' : category)}
              className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                selectedCategory === category 
                  ? 'bg-blue-50 dark:bg-blue-900 border-blue-300 dark:border-blue-600' 
                  : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900 dark:text-white">{documentsByCategory[category] || 0}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400 capitalize">{category}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Search and Filters */}
        <div className="flex space-x-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Search documents..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="">All Categories</option>
            {categories.map(category => (
              <option key={category} value={category} className="capitalize">
                {category}
              </option>
            ))}
          </select>
        </div>

        {/* Documents Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDocuments.map(doc => (
            <div 
              key={doc.id}
              onClick={() => setSelectedDocument(doc)}
              className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">{getFileIcon(doc.type)}</span>
                  <div>
                    <h3 className="font-medium text-gray-900 dark:text-white">{doc.name}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 capitalize">{doc.category}</p>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(doc.status)}`}>
                  {doc.status}
                </span>
              </div>

              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{doc.description}</p>

              <div className="flex justify-between items-center text-xs text-gray-500 dark:text-gray-400">
                <span>{formatFileSize(doc.size)}</span>
                <span>{doc.uploadDate}</span>
              </div>

              {doc.tags && doc.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {doc.tags.slice(0, 3).map((tag, index) => (
                    <span key={index} className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded text-xs">
                      {tag}
                    </span>
                  ))}
                  {doc.tags.length > 3 && (
                    <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded text-xs">
                      +{doc.tags.length - 3}
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {filteredDocuments.length === 0 && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📄</div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No documents found</h3>
            <p className="text-gray-600 dark:text-gray-400">
              {searchTerm || selectedCategory ? 'Try adjusting your search or filters' : 'Upload your first document to get started'}
            </p>
          </div>
        )}

        {/* Document Detail Modal */}
        {selectedDocument && (
          <DocumentDetailView 
            document={selectedDocument} 
            onClose={() => setSelectedDocument(null)} 
          />
        )}

        {/* Document Form Modal */}
        {showForm && (
          <DocumentForm
            isOpen={showForm}
            onClose={() => setShowForm(false)}
            onSubmit={handleAddDocument}
            candidates={candidates}
            clients={clients}
          />
        )}
      </div>
    );
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading ATS...</p>
        </div>
      </div>
    );
  }

  // Render current module
  const renderCurrentModule = () => {
    switch (activeModule) {
      case 'dashboard': return <Dashboard />;
      case 'jobs': return <JobsModule />;
      case 'clients': return <ClientsModule />;
      case 'candidates': return <CandidatesModule />;
      case 'placements': return <PlacementsModule />;
      case 'interviews': return <InterviewsModule />;
      case 'timesheets': return <TimesheetsModule />;
      case 'invoicing': return <InvoicingModule />;
      case 'reports': return <ReportsModule />;
      case 'documents': return <DocumentsModule />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className={`bg-gray-100 dark:bg-gray-900 min-h-screen font-sans ${darkMode ? 'dark' : ''}`}>
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-20">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <span className="text-xl">☰</span>
              </button>
              <div className="flex items-center space-x-3">
                <img 
                  src="https://accuratestaffinginc.com/wp-content/uploads/2019/09/logo-2.png"
                  alt="Accurate Staffing Inc"
                  className="h-8 w-auto"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextElementSibling.style.display = 'block';
                  }}
                />
                <span className="text-xl font-bold text-blue-600 dark:text-blue-400 hidden">AS</span>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                  Accurate Staffing ATS
                </h1>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                title="Toggle dark mode"
              >
                <span className="text-xl">{darkMode ? '☀️' : '🌙'}</span>
              </button>
              <button
                onClick={resetToDemo}
                className="p-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                title="Reset to demo data"
              >
                <span className="text-xl">🔄</span>
              </button>
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                <span className="text-white text-sm font-medium">A</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`bg-white dark:bg-gray-800 shadow-sm border-r border-gray-200 dark:border-gray-700 transition-all duration-300 z-10 sticky top-[68px] h-[calc(100vh-68px)] ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        }`}>
          <nav className="p-4">
            <div className="space-y-2">
              {navigationItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => setActiveModule(item.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                    activeModule === item.id
                      ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <span className="text-xl">{item.icon}</span>
                  {!sidebarCollapsed && <span className="font-medium">{item.label}</span>}
                </button>
              ))}
            </div>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          {renderCurrentModule()}
        </main>
      </div>
    </div>
  );
}
