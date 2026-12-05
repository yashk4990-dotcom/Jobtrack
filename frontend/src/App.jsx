
import { useEffect, useMemo, useState } from 'react';
import { authAPI, applicationAPI } from './api';
import './App.css';
import './reminders.css';

const STATUSES = ['Applied', 'Interview', 'Selected', 'Rejected'];

const EMPTY_FORM = {
  companyName: '',
  jobRole: '',
  status: 'Applied',
  appliedDate: '',
  interviewDate: '',
  followUpDate: '',
  applicationDeadline: '',
  assignmentDate: '',
  offerDeadline: '',
  location: '',
  jobType: 'Full Time',
  notes: ''
};

const STORAGE_KEYS = {
  customReminders: 'jobTrackCustomReminders',
  readNotifications: 'jobTrackReadNotifications',
  dismissedNotifications: 'jobTrackDismissedNotifications',
  notificationEvents: 'jobTrackNotificationEvents',
  completedNotifications: 'jobTrackCompletedNotifications',
  snoozedNotifications: 'jobTrackSnoozedNotifications'
};
function readStorage(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function dateDifference(dateString) {
  if (!dateString) return null;

  const target = new Date(`${dateString}T00:00:00`);
  const today = new Date(`${localDateString()}T00:00:00`);

  if (Number.isNaN(target.getTime())) return null;

  return Math.round((target - today) / 86400000);
}

function formatDate(dateString) {
  if (!dateString) return 'Date not added';

  const date = new Date(`${dateString}T00:00:00`);

  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function dateReminder(id, title, message, date, application, kind) {
  const difference = dateDifference(date);

  if (difference === null || difference > 7 || difference < -30) {
    return null;
  }

  let timing = 'Upcoming';

  if (difference < 0) timing = 'Overdue';
  if (difference === 0) timing = 'Today';
  if (difference === 1) timing = 'Tomorrow';

  return {
    id,
    title,
    message: `${message} · ${formatDate(date)}`,
    date,
    timing,
    kind,
    applicationId: application.id,
    companyName: application.companyName
  };
}

function App() {
  // Authentication
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState('login');

  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: ''
  });

  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Applications are loaded from backend
  const [applications, setApplications] = useState([]);
  const [appLoading, setAppLoading] = useState(false);
  const [appError, setAppError] = useState('');

  // Reminder storage remains in localStorage
  const [customReminders, setCustomReminders] = useState(() =>
      readStorage(STORAGE_KEYS.customReminders, [])
  );

  const [readNotifications, setReadNotifications] = useState(() =>
      readStorage(STORAGE_KEYS.readNotifications, [])
  );

  const [dismissedNotifications, setDismissedNotifications] = useState(() =>
      readStorage(STORAGE_KEYS.dismissedNotifications, [])
  );

  const [notificationEvents, setNotificationEvents] = useState(() =>
      readStorage(STORAGE_KEYS.notificationEvents, [])
  );

  const [completedNotifications, setCompletedNotifications] = useState(() =>
      readStorage(STORAGE_KEYS.completedNotifications, [])
  );

  const [snoozedNotifications, setSnoozedNotifications] = useState(() =>
      readStorage(STORAGE_KEYS.snoozedNotifications, {})
  );

  // Application form
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [savingApplication, setSavingApplication] = useState(false);

  // Dashboard filters
  const [activePage, setActivePage] = useState('Dashboard');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [sortOrder, setSortOrder] = useState('newest');

  // Notification panel
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCustomReminderForm, setShowCustomReminderForm] = useState(false);
  const [customReminderTitle, setCustomReminderTitle] = useState('');
  const [customReminderDate, setCustomReminderDate] = useState('');
  const [editingCustomReminderId, setEditingCustomReminderId] = useState(null);

  // Restore existing backend session
  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      try {
        const user = await authAPI.me();

        if (cancelled) return;

        setCurrentUser(user);
        setAppLoading(true);

        const records = await applicationAPI.getAll();

        if (!cancelled) {
          setApplications(Array.isArray(records) ? records : []);
        }
      } catch (error) {
        if (!cancelled) {
          setCurrentUser(null);
          setApplications([]);

          if (!String(error.message).includes('401')) {
            setAuthError(error.message);
          }
        }
      } finally {
        if (!cancelled) {
          setAppLoading(false);
          setAuthLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // Save reminder data in localStorage
  useEffect(() => {
    localStorage.setItem(
        STORAGE_KEYS.customReminders,
        JSON.stringify(customReminders)
    );
  }, [customReminders]);

  useEffect(() => {
    localStorage.setItem(
        STORAGE_KEYS.readNotifications,
        JSON.stringify(readNotifications)
    );
  }, [readNotifications]);

  useEffect(() => {
    localStorage.setItem(
        STORAGE_KEYS.dismissedNotifications,
        JSON.stringify(dismissedNotifications)
    );
  }, [dismissedNotifications]);

  useEffect(() => {
    localStorage.setItem(
        STORAGE_KEYS.notificationEvents,
        JSON.stringify(notificationEvents)
    );
  }, [notificationEvents]);

  useEffect(() => {
    localStorage.setItem(
        STORAGE_KEYS.completedNotifications,
        JSON.stringify(completedNotifications)
    );
  }, [completedNotifications]);

  useEffect(() => {
    localStorage.setItem(
        STORAGE_KEYS.snoozedNotifications,
        JSON.stringify(snoozedNotifications)
    );
  }, [snoozedNotifications]);

  // Authentication form
  function handleAuthChange(e) {
    const { name, value } = e.target;

    setAuthForm(prev => ({
      ...prev,
      [name]: value
    }));
  }

  async function loadApplications() {
    setAppLoading(true);
    setAppError('');

    try {
      const records = await applicationAPI.getAll();
      setApplications(Array.isArray(records) ? records : []);
    } catch (error) {
      setAppError(error.message);
      throw error;
    } finally {
      setAppLoading(false);
    }
  }

  // Signup and login
  async function handleAuthSubmit(e) {
    e.preventDefault();

    setAuthError('');
    setAuthMessage('');

    if (!authForm.email.trim() || !authForm.password) {
      setAuthError('Please enter your email and password.');
      return;
    }

    if (authMode === 'register' && !authForm.name.trim()) {
      setAuthError('Please enter your name.');
      return;
    }

    setAuthBusy(true);

    try {
      // REGISTER
      if (authMode === 'register') {
        await authAPI.register({
          name: authForm.name.trim(),
          email: authForm.email.trim(),
          password: authForm.password
        });

        // Registration ke baad login screen par bhejo
        setAuthMode('login');

        setAuthForm(prev => ({
          ...prev,
          name: '',
          password: ''
        }));

        setAuthMessage(
            'Account created successfully! Please login with your email and password.'
        );

        return;
      }

      // LOGIN
      const user = await authAPI.login({
        email: authForm.email.trim(),
        password: authForm.password
      });

      setCurrentUser(user);
      setActivePage('Dashboard');
      setSearch('');
      setFilterStatus('All');
      setSelectedApplication(null);
      setShowForm(false);
      setAuthMessage('');

      await loadApplications();

    } catch (error) {
      setCurrentUser(null);
      setApplications([]);

      setAuthError(
          error.message || 'Unable to continue. Please try again.'
      );
    } finally {
      setAuthBusy(false);
    }
  }

  // Logout
  async function handleLogout() {
    try {
      await authAPI.logout();
    } catch (error) {
      console.error('Logout request failed:', error);
    } finally {
      setCurrentUser(null);
      setApplications([]);
      setSelectedApplication(null);
      setShowForm(false);
      setEditId(null);
      setFormData(EMPTY_FORM);
      setAuthForm({ name: '', email: '', password: '' });
      setAuthMode('login');
      setAuthError('');
      setAuthMessage('');
      setAppError('');
      setActivePage('Dashboard');
      setShowNotifications(false);
    }
  }

  // Application form functions
  function handleChange(e) {
    const { name, value } = e.target;

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  }

  function openAddForm() {
    setFormData(EMPTY_FORM);
    setEditId(null);
    setShowForm(true);
    setSelectedApplication(null);
    setAppError('');
  }

  function openEditForm(app) {
    setFormData({
      companyName: app.companyName || '',
      jobRole: app.jobRole || '',
      status: app.status || 'Applied',
      appliedDate: app.appliedDate || '',
      interviewDate: app.interviewDate || '',
      followUpDate: app.followUpDate || '',
      applicationDeadline: app.applicationDeadline || '',
      assignmentDate: app.assignmentDate || '',
      offerDeadline: app.offerDeadline || '',
      location: app.location || '',
      jobType: app.jobType || 'Full Time',
      notes: app.notes || ''
    });

    setEditId(app.id);
    setShowForm(true);
    setSelectedApplication(null);
    setAppError('');
  }

  function closeForm() {
    setShowForm(false);
    setEditId(null);
    setFormData(EMPTY_FORM);
    setAppError('');
  }

  function addNotificationEvent(title, message, application) {
    const event = {
      id: `event-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      title,
      message: `${application.companyName} · ${application.jobRole}`,
      date: localDateString(),
      timing: 'New',
      kind: 'event',
      applicationId: application.id,
      companyName: application.companyName
    };

    setNotificationEvents(prev => [event, ...prev].slice(0, 100));
  }

  // Save or update application
  async function handleSubmit(e) {
    e.preventDefault();

    if (savingApplication) return;

    setSavingApplication(true);
    setAppError('');

    try {
      const previous = editId !== null
          ? applications.find(app => app.id === editId)
          : null;

      const savedApplication = editId !== null
          ? await applicationAPI.update(editId, formData)
          : await applicationAPI.add(formData);

      if (editId !== null) {
        setApplications(prev =>
            prev.map(app =>
                app.id === editId ? savedApplication : app
            )
        );

        if (previous && previous.status !== savedApplication.status) {
          addNotificationEvent(
              `Status changed to ${savedApplication.status}`,
              'Application status was updated',
              savedApplication
          );
        }
      } else {
        setApplications(prev => [savedApplication, ...prev]);

        addNotificationEvent(
            'Application added',
            'New job application saved',
            savedApplication
        );
      }

      closeForm();
    } catch (error) {
      setAppError(error.message || 'Unable to save application.');
    } finally {
      setSavingApplication(false);
    }
  }

  // Delete application
  async function handleDelete(id) {
    const confirmed = window.confirm(
        'Are you sure you want to delete this application?'
    );

    if (!confirmed) return;

    setAppError('');

    try {
      await applicationAPI.delete(id);

      setApplications(prev => prev.filter(app => app.id !== id));

      setCustomReminders(prev =>
          prev.filter(reminder => reminder.applicationId !== id)
      );

      if (selectedApplication?.id === id) {
        setSelectedApplication(null);
      }
    } catch (error) {
      setAppError(error.message || 'Unable to delete application.');
    }
  }

  // Delete all applications
  async function handleClearAll() {
    const confirmed = window.confirm(
        'Delete all your application records permanently from the database?'
    );

    if (!confirmed) return;

    setAppError('');

    try {
      await Promise.all(
          applications.map(app => applicationAPI.delete(app.id))
      );

      setApplications([]);
      setSelectedApplication(null);
      setCustomReminders([]);
    } catch (error) {
      setAppError(
          error.message ||
          'Unable to clear all applications. Please try again.'
      );

      try {
        await loadApplications();
      } catch {
        // Original error is already displayed.
      }
    }
  }

  function handleStatClick(status) {
    setFilterStatus(status);
    setActivePage('Dashboard');
  }

  // Filter and sort applications
  const filteredApplications = useMemo(() => {
    let result = [...applications];

    if (activePage === 'Interviews') {
      result = result.filter(app => app.status === 'Interview');
    }

    if (filterStatus !== 'All') {
      result = result.filter(app => app.status === filterStatus);
    }

    if (search.trim()) {
      const term = search.toLowerCase();

      result = result.filter(app =>
          (app.companyName || '').toLowerCase().includes(term) ||
          (app.jobRole || '').toLowerCase().includes(term) ||
          (app.location || '').toLowerCase().includes(term)
      );
    }

    result.sort((a, b) => {
      const dateA = a.appliedDate || '';
      const dateB = b.appliedDate || '';

      return sortOrder === 'newest'
          ? dateB.localeCompare(dateA)
          : dateA.localeCompare(dateB);
    });

    return result;
  }, [applications, search, filterStatus, sortOrder, activePage]);

  // Dashboard statistics
  const stats = {
    total: applications.length,
    applied: applications.filter(a => a.status === 'Applied').length,
    interviews: applications.filter(a => a.status === 'Interview').length,
    selected: applications.filter(a => a.status === 'Selected').length,
    rejected: applications.filter(a => a.status === 'Rejected').length
  };

  // Generate notifications
  const notifications = useMemo(() => {
    const generated = [];

    applications.forEach(app => {
      if (app.interviewDate && app.status === 'Interview') {
        const item = dateReminder(
            `app-${app.id}-interview-${app.interviewDate}`,
            'Interview reminder',
            `${app.companyName}: ${app.jobRole}`,
            app.interviewDate,
            app,
            'interview'
        );

        if (item) generated.push(item);
      }

      if (app.followUpDate && !['Selected', 'Rejected'].includes(app.status)) {
        const item = dateReminder(
            `app-${app.id}-followup-${app.followUpDate}`,
            'Follow-up reminder',
            `${app.companyName}: contact the recruiter`,
            app.followUpDate,
            app,
            'follow-up'
        );

        if (item) generated.push(item);
      }

      if (
          app.applicationDeadline &&
          !['Selected', 'Rejected'].includes(app.status)
      ) {
        const item = dateReminder(
            `app-${app.id}-deadline-${app.applicationDeadline}`,
            'Application deadline',
            `${app.companyName}: application closing date`,
            app.applicationDeadline,
            app,
            'deadline'
        );

        if (item) generated.push(item);
      }

      if (
          app.assignmentDate &&
          !['Selected', 'Rejected'].includes(app.status)
      ) {
        const item = dateReminder(
            `app-${app.id}-assignment-${app.assignmentDate}`,
            'Assignment / assessment due',
            `${app.companyName}: complete the assigned task`,
            app.assignmentDate,
            app,
            'assignment'
        );

        if (item) generated.push(item);
      }

      if (app.offerDeadline && app.status === 'Selected') {
        const item = dateReminder(
            `app-${app.id}-offer-${app.offerDeadline}`,
            'Offer acceptance deadline',
            `${app.companyName}: respond to the offer`,
            app.offerDeadline,
            app,
            'offer'
        );

        if (item) generated.push(item);
      }

      const pendingDays = app.appliedDate
          ? dateDifference(app.appliedDate)
          : null;

      if (
          app.status === 'Applied' &&
          pendingDays !== null &&
          pendingDays <= -7
      ) {
        generated.push({
          id: `app-${app.id}-pending-response`,
          title: 'Response pending',
          message: `${app.companyName}: no status update for 7 or more days`,
          date: app.appliedDate,
          timing: 'Check',
          kind: 'response',
          applicationId: app.id,
          companyName: app.companyName
        });
      }
    });

    // Custom reminders
    customReminders.forEach(reminder => {
      const difference = dateDifference(reminder.date);

      if (
          difference === null ||
          difference > 7 ||
          difference < -30
      ) {
        return;
      }

      let timing = 'Upcoming';

      if (difference < 0) timing = 'Overdue';
      if (difference === 0) timing = 'Today';
      if (difference === 1) timing = 'Tomorrow';

      generated.push({
        id: `custom-${reminder.id}`,
        title: reminder.title,
        message: reminder.applicationId
            ? `${reminder.companyName || 'Application'} · ${formatDate(reminder.date)}`
            : `Personal reminder · ${formatDate(reminder.date)}`,
        date: reminder.date,
        timing,
        kind: 'custom',
        applicationId: reminder.applicationId || null,
        companyName: reminder.companyName || ''
      });
    });

    return [...generated, ...notificationEvents]
        .filter(item => !dismissedNotifications.includes(item.id))
        .filter(item => !completedNotifications.includes(item.id))
        .filter(item => {
          const snoozedUntil = snoozedNotifications[item.id];

          return !snoozedUntil || snoozedUntil <= localDateString();
        })
        .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  }, [
    applications,
    customReminders,
    notificationEvents,
    dismissedNotifications,
    completedNotifications,
    snoozedNotifications
  ]);

  const unreadCount = notifications.filter(
      item => !readNotifications.includes(item.id)
  ).length;

  // Notification actions
  function markNotificationRead(id) {
    setReadNotifications(prev =>
        prev.includes(id) ? prev : [...prev, id]
    );
  }

  function markAllNotificationsRead() {
    setReadNotifications(prev => [
      ...new Set([
        ...prev,
        ...notifications.map(item => item.id)
      ])
    ]);
  }

  function dismissNotification(id) {
    setDismissedNotifications(prev =>
        prev.includes(id) ? prev : [...prev, id]
    );
  }

  function clearNotifications() {
    setDismissedNotifications(prev => [
      ...new Set([
        ...prev,
        ...notifications.map(item => item.id)
      ])
    ]);

    setShowNotifications(false);
  }

  function completeNotification(id) {
    setCompletedNotifications(prev =>
        prev.includes(id) ? prev : [...prev, id]
    );

    markNotificationRead(id);
  }

  function snoozeNotification(id, days) {
    const snoozeDate = new Date();

    snoozeDate.setDate(snoozeDate.getDate() + days);

    setSnoozedNotifications(prev => ({
      ...prev,
      [id]: localDateString(snoozeDate)
    }));

    markNotificationRead(id);
  }

  // Add or edit custom reminder
  function openCustomReminderForm() {
    setEditingCustomReminderId(null);
    setCustomReminderTitle('');
    setCustomReminderDate('');
    setShowCustomReminderForm(true);
    setShowNotifications(true);
  }

  function startEditCustomReminder(item) {
    const reminderId = Number(item.id.replace('custom-', ''));

    const reminder = customReminders.find(
        current => current.id === reminderId
    );

    if (!reminder) return;

    setEditingCustomReminderId(reminder.id);
    setCustomReminderTitle(reminder.title);
    setCustomReminderDate(reminder.date);
    setShowCustomReminderForm(true);
    setShowNotifications(true);
  }

  function cancelCustomReminderForm() {
    setEditingCustomReminderId(null);
    setCustomReminderTitle('');
    setCustomReminderDate('');
    setShowCustomReminderForm(false);
  }

  function addCustomReminder(e) {
    e.preventDefault();

    if (!customReminderTitle.trim() || !customReminderDate) {
      return;
    }

    if (editingCustomReminderId !== null) {
      setCustomReminders(prev =>
          prev.map(reminder =>
              reminder.id === editingCustomReminderId
                  ? {
                    ...reminder,
                    title: customReminderTitle.trim(),
                    date: customReminderDate
                  }
                  : reminder
          )
      );
    } else {
      const newReminder = {
        id: Date.now(),
        title: customReminderTitle.trim(),
        date: customReminderDate
      };

      setCustomReminders(prev => [newReminder, ...prev]);
    }

    cancelCustomReminderForm();
  }

  function openNotification(item) {
    markNotificationRead(item.id);
    setShowNotifications(false);

    if (item.applicationId) {
      const app = applications.find(
          application => application.id === item.applicationId
      );

      if (app) {
        setSelectedApplication(app);
        setShowForm(false);
      }
    } else if (item.kind === 'custom') {
      navigate('Reminders');
    }
  }

  function navigate(page) {
    setActivePage(page);
    setShowForm(false);
    setSelectedApplication(null);
    setSearch('');
    setFilterStatus('All');
    setShowNotifications(false);
    setAppError('');
  }

  // Reusable reminder action buttons
  function renderReminderActions(item) {
    return (
        <div className="reminder-action-group">
          {item.kind === 'custom' && (
              <button
                  className="action-btn edit-btn"
                  onClick={() => startEditCustomReminder(item)}
              >
                Edit
              </button>
          )}

          {item.applicationId && (
              <button
                  className="action-btn view-btn"
                  onClick={() => openNotification(item)}
              >
                View
              </button>
          )}

          <button
              className="complete-btn"
              onClick={() => completeNotification(item.id)}
          >
            ✓ Complete
          </button>

          <select
              className="notification-snooze"
              aria-label="Snooze reminder"
              value=""
              onChange={e => {
                const days = Number(e.target.value);

                if (days) snoozeNotification(item.id, days);
              }}
          >
            <option value="">Snooze</option>
            <option value="1">1 day</option>
            <option value="3">3 days</option>
            <option value="7">7 days</option>
          </select>

          <button
              className="action-btn delete-btn"
              onClick={() => dismissNotification(item.id)}
          >
            Dismiss
          </button>
        </div>
    );
  }

  // Application table
  function renderTable(data) {
    if (data.length === 0) {
      return (
          <div className="empty-state">
            <div className="empty-icon">📂</div>
            <h3>No applications found</h3>
            <p>Add an application or change your search filters.</p>

            <button className="primary-btn" onClick={openAddForm}>
              + Add Application
            </button>
          </div>
      );
    }

    return (
        <div className="table-wrapper">
          <table>
            <thead>
            <tr>
              <th>Company</th>
              <th>Job Role</th>
              <th>Status</th>
              <th>Applied Date</th>
              <th>Actions</th>
            </tr>
            </thead>

            <tbody>
            {data.map(app => (
                <tr key={app.id}>
                  <td>
                    <strong>{app.companyName}</strong>
                    <small>{app.location || 'Location not added'}</small>
                  </td>

                  <td>{app.jobRole}</td>

                  <td>
                  <span className={`status-badge ${app.status.toLowerCase()}`}>
                    {app.status}
                  </span>
                  </td>

                  <td>{app.appliedDate}</td>

                  <td>
                    <div className="actions">
                      <button
                          className="action-btn view-btn"
                          onClick={() => setSelectedApplication(app)}
                      >
                        View
                      </button>

                      <button
                          className="action-btn edit-btn"
                          onClick={() => openEditForm(app)}
                      >
                        Edit
                      </button>

                      <button
                          className="action-btn delete-btn"
                          onClick={() => handleDelete(app.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
            ))}
            </tbody>
          </table>
        </div>
    );
  }

  // Initial loading screen
  if (authLoading) {
    return (
        <div className="auth-screen">
          <div className="auth-card">
            <h1>JobTrack<span>.</span></h1>
            <p>Checking your login session...</p>
          </div>
        </div>
    );
  }

  // Login and registration screen
  if (!currentUser) {
    return (
        <div className="auth-screen">
          <div className="auth-card">
            <div className="auth-brand">JobTrack<span>.</span></div>

            <p className="auth-subtitle">
              Organize your job search. Track every opportunity.
            </p>

            <div className="auth-tabs">
              <button
                  type="button"
                  className={authMode === 'login' ? 'active' : ''}
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError('');
                    setAuthMessage('');
                  }}
              >
                Login
              </button>

              <button
                  type="button"
                  className={authMode === 'register' ? 'active' : ''}
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError('');
                    setAuthMessage('');
                  }}
              >
                Register
              </button>
            </div>

            <h2>
              {authMode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>

            <p className="auth-description">
              {authMode === 'login'
                  ? 'Login to continue to your dashboard.'
                  : 'Register to start tracking your applications.'}
            </p>

            <form onSubmit={handleAuthSubmit}>
              {authMode === 'register' && (
                  <div className="auth-field">
                    <label>Full Name</label>
                    <input
                        type="text"
                        name="name"
                        placeholder="Enter your name"
                        value={authForm.name}
                        onChange={handleAuthChange}
                        required
                    />
                  </div>
              )}

              <div className="auth-field">
                <label>Email Address</label>
                <input
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    value={authForm.email}
                    onChange={handleAuthChange}
                    required
                />
              </div>

              <div className="auth-field">
                <label>Password</label>
                <input
                    type="password"
                    name="password"
                    placeholder="Enter your password"
                    value={authForm.password}
                    onChange={handleAuthChange}
                    minLength="6"
                    required
                />
              </div>

              {authMessage && (
                  <div className="auth-success">
                    {authMessage}
                  </div>
              )}

              {authError && (
                  <div className="auth-error">
                    {authError}
                  </div>
              )}

              <button
                  type="submit"
                  className="auth-submit"
                  disabled={authBusy}
              >
                {authBusy
                    ? 'Please wait...'
                    : authMode === 'login'
                        ? 'Login to JobTrack'
                        : 'Create Account'}
              </button>
            </form>

            <p className="auth-switch">
              {authMode === 'login'
                  ? "Don't have an account?"
                  : 'Already have an account?'}{' '}

              <button
                  type="button"
                  onClick={() => {
                    setAuthMode(authMode === 'login' ? 'register' : 'login');
                    setAuthError('');
                    setAuthMessage('');
                  }}
              >
                {authMode === 'login' ? 'Register' : 'Login'}
              </button>
            </p>
          </div>
        </div>
    );
  }

  const reminderPageItems = notifications;

  return (
      <div className="app-layout">

        {/* Sidebar */}
        <aside className="sidebar">
          <div className="brand">
            JobTrack<span>.</span>
          </div>

          <p className="nav-heading">WORKSPACE</p>

          {['Dashboard', 'My Applications', 'Interviews', 'Reminders'].map(page => (
              <button
                  key={page}
                  className={`nav-item ${activePage === page ? 'active' : ''}`}
                  onClick={() => navigate(page)}
              >
                {page === 'Dashboard' && '▦'}
                {page === 'My Applications' && '▤'}
                {page === 'Interviews' && '▣'}
                {page === 'Reminders' && '♢'}

                <span>{page}</span>

                {page === 'Reminders' && unreadCount > 0 && (
                    <span className="nav-count">{unreadCount}</span>
                )}
              </button>
          ))}

          <div className="sidebar-bottom">
            <div className="welcome-content">
              <h2>Welcome, {currentUser.name}!</h2>
              <p>Ready to take the next step in your career?</p>
            </div>

            <button
                type="button"
                className="logout-btn"
                onClick={handleLogout}
                title="Logout from your account"
            >
              <span className="logout-icon">↪</span>
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="main-content">
          <header className="topbar">
            <div>
              <h1>{activePage}</h1>
              <p>Manage and track your job applications.</p>
            </div>

            <div className="topbar-actions">
              <div className="notification-container">
                <button
                    className={`notification-bell ${showNotifications ? 'is-open' : ''}`}
                    aria-label="Open notifications"
                    aria-expanded={showNotifications}
                    onClick={() => setShowNotifications(prev => !prev)}
                >
                  <span className="bell-symbol">🔔</span>

                  {unreadCount > 0 && (
                      <span className="notification-count">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                  )}
                </button>

                {showNotifications && (
                    <div className="notification-panel">
                      <div className="notification-panel-header">
                        <div>
                          <h3>Notifications</h3>
                          <p>
                            {unreadCount} unread · {notifications.length} total
                          </p>
                        </div>

                        <button
                            className="notification-text-btn"
                            onClick={markAllNotificationsRead}
                        >
                          Mark all read
                        </button>
                      </div>

                      <div className="notification-toolbar">
                        <button
                            className="notification-text-btn"
                            onClick={() => {
                              if (showCustomReminderForm) {
                                cancelCustomReminderForm();
                              } else {
                                openCustomReminderForm();
                              }
                            }}
                        >
                          + Add reminder
                        </button>

                        <button
                            className="notification-text-btn danger-text"
                            onClick={clearNotifications}
                        >
                          Clear all
                        </button>
                      </div>

                      {showCustomReminderForm && (
                          <form
                              className="custom-reminder-form"
                              onSubmit={addCustomReminder}
                          >
                            <h4>
                              {editingCustomReminderId !== null
                                  ? 'Edit Custom Reminder'
                                  : 'Add Custom Reminder'}
                            </h4>

                            <input
                                type="text"
                                placeholder="Reminder title"
                                value={customReminderTitle}
                                onChange={e => setCustomReminderTitle(e.target.value)}
                                required
                            />

                            <input
                                type="date"
                                value={customReminderDate}
                                onChange={e => setCustomReminderDate(e.target.value)}
                                required
                            />

                            <div className="custom-reminder-actions">
                              <button
                                  type="button"
                                  className="secondary-btn"
                                  onClick={cancelCustomReminderForm}
                              >
                                Cancel
                              </button>

                              <button type="submit" className="primary-btn">
                                {editingCustomReminderId !== null ? 'Update' : 'Save'}
                              </button>
                            </div>
                          </form>
                      )}

                      <div className="notification-list">
                        {notifications.length === 0 ? (
                            <div className="notification-empty">
                              <span>🔔</span>
                              <strong>You're all caught up!</strong>
                              <p>No reminders right now.</p>
                            </div>
                        ) : (
                            notifications.map(item => {
                              const isRead = readNotifications.includes(item.id);

                              return (
                                  <div
                                      className={`notification-item ${isRead ? 'read' : 'unread'}`}
                                      key={item.id}
                                  >
                                    <button
                                        className="notification-open"
                                        onClick={() => openNotification(item)}
                                    >
                              <span className={`notification-kind ${item.kind}`}>
                                {item.kind === 'interview' ? '▣' :
                                    item.kind === 'follow-up' ? '☎' :
                                        item.kind === 'deadline' ? '◷' :
                                            item.kind === 'assignment' ? '✓' :
                                                item.kind === 'offer' ? '★' :
                                                    item.kind === 'response' ? '✉' :
                                                        item.kind === 'custom' ? '◆' : '•'}
                              </span>

                                      <span className="notification-copy">
                                <strong>{item.title}</strong>
                                <small>{item.message}</small>
                                <em>{item.timing}</em>
                              </span>

                                      {!isRead && <span className="unread-dot" />}
                                    </button>

                                    <button
                                        className="notification-dismiss"
                                        aria-label="Dismiss notification"
                                        onClick={() => dismissNotification(item.id)}
                                    >
                                      ×
                                    </button>

                                    {renderReminderActions(item)}
                                  </div>
                              );
                            })
                        )}
                      </div>
                    </div>
                )}
              </div>

              <button className="primary-btn" onClick={openAddForm}>
                + Add Application
              </button>
            </div>
          </header>

          {appError && (
              <div className="app-error">
                {appError}
                <button type="button" onClick={() => setAppError('')}>×</button>
              </div>
          )}

          {appLoading && (
              <div className="loading-message">
                Loading your applications...
              </div>
          )}

          {/* Dashboard */}
          {activePage === 'Dashboard' && (
              <>
                <section className="welcome-banner">
                  <div>
                    <h2>Your career journey starts here.</h2>
                    <p>Keep all your job applications organized in one place.</p>
                  </div>

                  <div className="banner-icon">💼</div>
                </section>

                <section className="stats-grid">
                  <div
                      className={`stat-card ${filterStatus === 'All' ? 'active' : ''}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleStatClick('All')}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleStatClick('All');
                        }
                      }}
                  >
                    <span>Total Applications</span>
                    <h2>{stats.total}</h2>
                    <small>All applications</small>
                  </div>

                  <div
                      className={`stat-card ${filterStatus === 'Applied' ? 'active' : ''}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleStatClick('Applied')}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleStatClick('Applied');
                        }
                      }}
                  >
                    <span>Applied</span>
                    <h2>{stats.applied}</h2>
                    <small>Applications submitted</small>
                  </div>

                  <div
                      className={`stat-card ${filterStatus === 'Interview' ? 'active' : ''}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleStatClick('Interview')}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleStatClick('Interview');
                        }
                      }}
                  >
                    <span>Interviews</span>
                    <h2>{stats.interviews}</h2>
                    <small>Interview opportunities</small>
                  </div>

                  <div
                      className={`stat-card ${filterStatus === 'Selected' ? 'active' : ''}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleStatClick('Selected')}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleStatClick('Selected');
                        }
                      }}
                  >
                    <span>Selected</span>
                    <h2>{stats.selected}</h2>
                    <small>Successful applications</small>
                  </div>

                  <div
                      className={`stat-card ${filterStatus === 'Rejected' ? 'active' : ''}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleStatClick('Rejected')}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleStatClick('Rejected');
                        }
                      }}
                  >
                    <span>Rejected</span>
                    <h2>{stats.rejected}</h2>
                    <small>Unsuccessful applications</small>
                  </div>
                </section>
              </>
          )}

          {/* Reminders page */}
          {activePage === 'Reminders' ? (
              <section className="content-section">
                <div className="section-header">
                  <div>
                    <h2>All Reminders</h2>
                    <p>{reminderPageItems.length} reminders and notifications</p>
                  </div>

                  <button
                      className="primary-btn"
                      onClick={openCustomReminderForm}
                  >
                    + Add Reminder
                  </button>
                </div>

                {reminderPageItems.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon">🔔</div>
                      <h3>No reminders yet</h3>
                      <p>
                        Interview dates, deadlines and custom reminders will appear here.
                      </p>
                    </div>
                ) : (
                    <div className="reminder-page-list">
                      {reminderPageItems.map(item => (
                          <div className="reminder-page-item" key={item.id}>
                            <div className="reminder-page-copy">
                              <strong>{item.title}</strong>
                              <p>{item.message}</p>
                              <small>
                                {item.timing} · {formatDate(item.date)}
                              </small>
                            </div>

                            <div className="reminder-page-actions">
                              {renderReminderActions(item)}
                            </div>
                          </div>
                      ))}
                    </div>
                )}
              </section>
          ) : (
              <>
                {activePage !== 'Reminders' && (
                    <section className="content-section">
                      <div className="section-header">
                        <div>
                          <h2>
                            {activePage === 'Interviews'
                                ? 'Interview Applications'
                                : activePage === 'My Applications'
                                    ? 'All Applications'
                                    : 'Recent Applications'}
                          </h2>

                          <p>{filteredApplications.length} applications found</p>
                        </div>
                      </div>

                      <div className="toolbar">
                        <input
                            type="search"
                            placeholder="Search company, role or location..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />

                        <select
                            value={filterStatus}
                            onChange={e => setFilterStatus(e.target.value)}
                        >
                          <option value="All">All Statuses</option>

                          {STATUSES.map(status => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                          ))}
                        </select>

                        <select
                            value={sortOrder}
                            onChange={e => setSortOrder(e.target.value)}
                        >
                          <option value="newest">Newest First</option>
                          <option value="oldest">Oldest First</option>
                        </select>
                      </div>

                      {renderTable(
                          activePage === 'Dashboard'
                              ? filteredApplications.slice(0, 5)
                              : filteredApplications
                      )}

                      {activePage === 'Dashboard' &&
                          filteredApplications.length > 5 && (
                              <button
                                  className="text-btn"
                                  onClick={() => navigate('My Applications')}
                              >
                                View all applications →
                              </button>
                          )}
                    </section>
                )}

                {/* Application overview */}
                {activePage === 'Dashboard' && (
                    <section className="content-section">
                      <h2>Application Overview</h2>

                      <div className="overview-list">
                        {STATUSES.map(status => {
                          const count = applications.filter(
                              app => app.status === status
                          ).length;

                          const percentage = stats.total
                              ? (count / stats.total) * 100
                              : 0;

                          return (
                              <div className="overview-item" key={status}>
                                <div className="overview-label">
                                  <span>{status}</span>
                                  <strong>{count}</strong>
                                </div>

                                <div className="progress-track">
                                  <div
                                      className={`progress-fill ${status.toLowerCase()}`}
                                      style={{ width: `${percentage}%` }}
                                  />
                                </div>
                              </div>
                          );
                        })}
                      </div>
                    </section>
                )}

                {activePage === 'Interviews' && (
                    <section className="content-section">
                      <h2>Interview Information</h2>

                      <p className="section-description">
                        Add an interview date while creating or editing an application.
                        Upcoming dates will also appear in Reminders.
                      </p>
                    </section>
                )}

                {activePage === 'My Applications' && (
                    <section className="content-section settings-section">
                      <div>
                        <h2>Data Management</h2>
                        <p>Remove all your application records from the database.</p>
                      </div>

                      <button
                          className="danger-outline"
                          onClick={handleClearAll}
                      >
                        Clear All Applications
                      </button>
                    </section>
                )}
              </>
          )}
        </main>

        
{/* Add/Edit application modal */}
{showForm && (
  <div className="modal-overlay">
    <div className="modal">
      <div className="modal-header">
        <div>
          <h2>
            {editId !== null ? 'Edit Application' : 'Add Application'}
          </h2>
          <p>Enter your job application details.</p>
        </div>

        <button className="close-btn" onClick={closeForm}>
          ×
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-grid">

          <div className="form-group">
            <label>Company Name *</label>
            <input
              name="companyName"
              value={formData.companyName}
              onChange={handleChange}
              placeholder="e.g. TCS"
              required
            />
          </div>

          <div className="form-group">
            <label>Job Role *</label>
            <input
              name="jobRole"
              value={formData.jobRole}
              onChange={handleChange}
              placeholder="e.g. Java Developer"
              required
            />
          </div>

          <div className="form-group">
            <label>Status *</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              required
            >
              {STATUSES.map(status => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Applied Date *</label>
            <input
              type="date"
              name="appliedDate"
              value={formData.appliedDate}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Location</label>
            <input
              name="location"
              value={formData.location}
              onChange={handleChange}
              placeholder="e.g. Noida"
            />
          </div>

          <div className="form-group">
            <label>Job Type</label>
            <select
              name="jobType"
              value={formData.jobType}
              onChange={handleChange}
            >
              <option>Full Time</option>
              <option>Part Time</option>
              <option>Internship</option>
              <option>Remote</option>
              <option>Contract</option>
            </select>
          </div>

          <div className="form-group full-width">
            <label>Notes (Optional)</label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              placeholder="Add job description or other details..."
              rows="3"
            />
          </div>

        </div>

        {appError && (
          <div className="auth-error">{appError}</div>
        )}

        <div className="modal-actions">
          <button
            type="button"
            className="secondary-btn"
            onClick={closeForm}
            disabled={savingApplication}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary-btn"
            disabled={savingApplication}
          >
            {savingApplication
              ? 'Saving...'
              : editId !== null
                ? 'Update Application'
                : 'Save Application'}
          </button>
        </div>
      </form>
    </div>
  </div>
)}

        
{/* Application details modal */}
{selectedApplication && (
    <div className="modal-overlay">
      <div className="modal details-modal">

        <div className="modal-header details-header">
          <div>
            <span className="details-label">APPLICATION DETAILS</span>
            <h2>{selectedApplication.companyName}</h2>
            <p>{selectedApplication.jobRole}</p>
          </div>

          <button
              className="close-btn"
              onClick={() => setSelectedApplication(null)}
          >
            ×
          </button>
        </div>

        <div className="details-status">
          <span className="detail-heading">Current Status</span>
          <span className={`status-badge ${selectedApplication.status.toLowerCase()}`}>
            {selectedApplication.status}
          </span>
        </div>

        <div className="details-grid">

          <div className="detail-card">
            <span>Applied Date</span>
            <strong>{formatDate(selectedApplication.appliedDate)}</strong>
          </div>

          <div className="detail-card">
            <span>Interview Date</span>
            <strong>{formatDate(selectedApplication.interviewDate)}</strong>
          </div>

          <div className="detail-card">
            <span>Follow-up Date</span>
            <strong>{formatDate(selectedApplication.followUpDate)}</strong>
          </div>

          <div className="detail-card">
            <span>Application Deadline</span>
            <strong>{formatDate(selectedApplication.applicationDeadline)}</strong>
          </div>

          <div className="detail-card">
            <span>Assignment Date</span>
            <strong>{formatDate(selectedApplication.assignmentDate)}</strong>
          </div>

          <div className="detail-card">
            <span>Offer Deadline</span>
            <strong>{formatDate(selectedApplication.offerDeadline)}</strong>
          </div>

          <div className="detail-card">
            <span>Location</span>
            <strong>{selectedApplication.location || 'Not added'}</strong>
          </div>

          <div className="detail-card">
            <span>Job Type</span>
            <strong>{selectedApplication.jobType || 'Not added'}</strong>
          </div>

        </div>

        <div className="details-notes">
          <span>Application Notes</span>
          <p>{selectedApplication.notes || 'No notes added'}</p>
        </div>

        <div className="modal-actions">
          <button
              className="secondary-btn"
              onClick={() => setSelectedApplication(null)}
          >
            Close
          </button>

          <button
              className="primary-btn"
              onClick={() => openEditForm(selectedApplication)}
          >
            Edit Application
          </button>
        </div>

      </div>
    </div>
)}
      </div>
  );
}

export default App;
