import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { 
  LayoutDashboard, 
  FileText, 
  User as UserIcon, 
  Settings as SettingsIcon,
  Bell, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Plus, 
  Calendar,
  Phone,
  Mail,
  UserCheck
} from "lucide-react";
import toast from "react-hot-toast";
import csrfManager from "../utils/csrfManager";
import Switch from '../DarkModeToggle';
import MediaCapture from '../components/report/MediaCapture';
import FileUpload from '../components/report/FileUpload';
import SeveritySlider from '../components/report/SeveritySlider';
import LocationPicker from '../components/report/LocationPicker';

const UserDashboard = () => {
  // Auth bypassed — static guest user (replace with real auth when needed)
  const user = {
    firstName: "Guest",
    lastName: "User",
    fullName: "Guest User",
    imageUrl: null,
    primaryEmailAddress: { emailAddress: "citizen@civiclens.org" }
  };
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("dashboard");
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    phone: "",
    email: "citizen@civiclens.org",
    notifyByEmail: false,
  });
  const [submitLoading, setSubmitLoading] = useState(false);

  // Vibe_codeing media state
  const [photoCapture, setPhotoCapture] = useState(null);  // from camera
  const [photoUpload, setPhotoUpload]   = useState(null);  // from drag-drop
  const [audioBlob, setAudioBlob]       = useState(null);  // voice note
  const [severity, setSeverity]         = useState(3);     // 1-5 slider
  const [coords, setCoords]             = useState(null);  // GPS
  const locationPickerRef               = useRef(null);

  // Notifications dropdown
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef(null);

  // Pre-fill email from user profile if Clerk is active
  useEffect(() => {
    if (user?.primaryEmailAddress?.emailAddress) {
      setFormData(prev => ({
        ...prev,
        email: user.primaryEmailAddress.emailAddress
      }));
    }
  }, [user]);

  // Fetch Issues
  const fetchIssues = async () => {
    setLoading(true);
    try {
      const response = await csrfManager.secureFetch("http://localhost:5000/api/issues");
      if (!response.ok) {
        throw new Error("Failed to fetch issues");
      }
      const data = await response.json();
      setIssues(data);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Unable to connect to database server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssues();
  }, []);

  // Notifications click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [dropdownRef]);

  // Submit Issue (enhanced with Vibe_codeing: camera, audio, severity, GPS)
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.description || !formData.email) {
      toast.error("Title, description, and email are required");
      return;
    }

    setSubmitLoading(true);

    // Resolve GPS coordinates via LocationPicker ref
    let locationCoords = coords;
    try {
      if (locationPickerRef.current) {
        locationCoords = await locationPickerRef.current.getCoordinates();
        setCoords(locationCoords);
      }
    } catch (err) {
      // Location is optional — warn but continue
      console.warn('Geolocation skipped:', err.message);
    }
    try {
      const body = new FormData();
      body.append("title",        formData.title);
      body.append("description",  formData.description);
      body.append("phone",        formData.phone);
      body.append("email",        formData.email);
      body.append("notifyByEmail", formData.notifyByEmail ? "true" : "false");
      body.append("severity",     severity);

      // Attach location data
      if (locationCoords) {
        body.append("latitude",     locationCoords.latitude);
        body.append("longitude",    locationCoords.longitude);
        body.append("location_text", `${locationCoords.latitude.toFixed(6)}, ${locationCoords.longitude.toFixed(6)}`);
      }

      // Attach image: prefer camera capture, then drag-drop upload
      const finalPhoto = photoCapture || photoUpload;
      if (finalPhoto) {
        if (finalPhoto instanceof Blob && !(finalPhoto instanceof File)) {
          body.append("file", finalPhoto, "captured-camera.jpg");
        } else {
          body.append("file", finalPhoto);
        }
      }

      // Attach audio voice note
      if (audioBlob) {
        body.append("audio", audioBlob, "voicenote.webm");
      }

      const response = await csrfManager.secureFetch("http://localhost:5000/api/issues", {
        method: "POST",
        body
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to submit issue");
      }

      toast.success("🎉 Issue reported successfully!");
      setFormData({ title: "", description: "", phone: "", email: user?.primaryEmailAddress?.emailAddress || "citizen@civiclens.org", notifyByEmail: false });
      setPhotoCapture(null);
      setPhotoUpload(null);
      setAudioBlob(null);
      setSeverity(3);
      setCoords(null);
      fetchIssues();
      setActiveTab("dashboard");
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to submit report.");
    } finally {
      setSubmitLoading(false);
    }
  };

  // Stats calculation
  const totalReports = issues.length;
  const pendingReports = issues.filter(i => i.status === "Pending" || !i.status).length;
  const resolvedReports = issues.filter(i => i.status === "Resolved").length;

  const statusColors = {
    "Pending": "bg-amber-100 text-amber-800 border-amber-250 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700",
    "In Progress": "bg-blue-100 text-blue-800 border-blue-250 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-700",
    "Resolved": "bg-emerald-100 text-emerald-800 border-emerald-250 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-700",
    "Rejected": "bg-red-100 text-red-800 border-red-250 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700"
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex text-slate-900 dark:text-slate-100 w-full">
      
      {/* 1. Sidebar Navigation */}
      <aside className="w-64 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between py-6">
        <div>
          {/* Logo */}
          <div className="px-6 flex items-center gap-3 mb-10">
            <div className="w-8 h-8 bg-[#00C853] rounded-xl flex items-center justify-center font-bold text-white shadow-md shadow-emerald-500/20">
              CL
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
              CivicLens
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="px-4 space-y-1.5">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition duration-200 ${
                activeTab === "dashboard"
                  ? "bg-slate-100 dark:bg-slate-900 text-[#00C853]"
                  : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </button>
            <button
              onClick={() => setActiveTab("issues")}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition duration-200 ${
                activeTab === "issues"
                  ? "bg-slate-100 dark:bg-slate-900 text-[#00C853]"
                  : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100"
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Report Issue</span>
            </button>
            <button
              onClick={() => setActiveTab("profile")}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition duration-200 ${
                activeTab === "profile"
                  ? "bg-slate-100 dark:bg-slate-900 text-[#00C853]"
                  : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100"
              }`}
            >
              <UserIcon className="w-4 h-4" />
              <span>Profile</span>
            </button>
            <button
              onClick={() => setActiveTab("settings")}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl transition duration-200 ${
                activeTab === "settings"
                  ? "bg-slate-100 dark:bg-slate-900 text-[#00C853]"
                  : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100"
              }`}
            >
              <SettingsIcon className="w-4 h-4" />
              <span>Settings</span>
            </button>
          </nav>
        </div>
      </aside>

      {/* 2. Main Content Panel */}
      <div className="flex-1 flex flex-col min-h-screen">
        
        {/* Top Header */}
        <header className="h-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-8 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white capitalize">
            {activeTab}
          </h2>
          <div className="flex items-center gap-4">
            
            {/* Notification Bell */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 rounded-xl border border-slate-200 dark:border-slate-800 transition"
              >
                <Bell className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                {totalReports > 0 && (
                  <span className="absolute top-1 right-1 bg-[#00C853] w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-slate-950" />
                )}
              </button>
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden z-55">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">
                    Notifications
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-900">
                    <div className="px-4 py-3 text-xs text-slate-500">
                      System Online: Loaded {totalReports} issue reports.
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* User Avatar */}
            {user?.imageUrl ? (
              <img src={user.imageUrl} alt="Avatar" className="w-8 h-8 rounded-full shadow-sm" />
            ) : (
              <div className="w-8 h-8 bg-[#00C853] rounded-full flex items-center justify-center font-bold text-white text-xs">
                {user?.firstName?.[0] || "C"}
              </div>
            )}

          </div>
        </header>

        {/* Dynamic Tab Content Area */}
        <main className="flex-1 p-8 overflow-y-auto">

          {/* Tab 1: Dashboard Feed & Stats */}
          {activeTab === "dashboard" && (
            <div className="space-y-8 animate-fade-slide-up">
              
              {/* Stats Bar */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-sm font-semibold text-slate-400">Total Reported</span>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">{totalReports}</p>
                  </div>
                  <div className="w-12 h-12 bg-slate-100 dark:bg-slate-900 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300">
                    <FileText className="w-6 h-6" />
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-sm font-semibold text-slate-400">Pending Actions</span>
                    <p className="text-3xl font-bold text-amber-500 mt-1">{pendingReports}</p>
                  </div>
                  <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/20 rounded-xl flex items-center justify-center text-amber-500">
                    <Clock className="w-6 h-6" />
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-sm font-semibold text-slate-400">Resolved Issues</span>
                    <p className="text-3xl font-bold text-emerald-500 mt-1">{resolvedReports}</p>
                  </div>
                  <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/20 rounded-xl flex items-center justify-center text-emerald-500">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                </div>
              </div>

              {/* Issues Grid Section */}
              <div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-6">Recent Reports Feed</h3>
                
                {loading && (
                  <div className="flex justify-center py-12">
                    <div className="w-10 h-10 border-4 border-[#00C853] border-t-transparent rounded-full animate-spin"></div>
                  </div>
                )}

                {error && (
                  <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-xl p-4 text-red-600 dark:text-red-400 text-sm flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {!loading && !error && issues.length === 0 && (
                  <div className="text-center py-16 bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-500">No issues reported yet. Click "Report Issue" to file one.</p>
                  </div>
                )}

                {!loading && !error && issues.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {issues.map(issue => (
                      <div 
                        key={issue.id} 
                        className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition duration-300 flex flex-col justify-between"
                      >
                        <div>
                          {issue.image_url && (
                            <img 
                              src={issue.image_url} 
                              alt={issue.title} 
                              className="w-full h-44 object-cover border-b border-slate-100 dark:border-slate-900"
                            />
                          )}
                          <div className="p-6 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusColors[issue.status] || statusColors["Pending"]}`}>
                                {issue.status || "Pending"}
                              </span>
                              <span className="text-xs text-slate-400 flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                {issue.created_at ? new Date(issue.created_at).toLocaleDateString() : "Recent"}
                              </span>
                            </div>
                            <h4 className="text-md font-bold text-slate-900 dark:text-white line-clamp-1">
                              {issue.title}
                            </h4>
                            <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-3 leading-relaxed">
                              {issue.description}
                            </p>
                          </div>
                        </div>
                        {issue.category && (
                          <div className="px-6 pb-6 pt-2">
                            <span className="text-xs font-semibold px-2 py-1 bg-slate-100 dark:bg-slate-900 rounded-lg text-slate-600 dark:text-slate-400">
                              {issue.category}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

              </div>

            </div>
          )}

          {/* Tab 2: Report Issue Form — enhanced with Vibe_codeing */}
          {activeTab === "issues" && (
            <div className="max-w-2xl mx-auto bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm animate-fade-slide-up">
              <div className="mb-6">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Submit a Civic Report</h3>
                <p className="text-sm text-slate-400 mt-1">Document the hazard with media, rate severity, and pin your location</p>
              </div>

              <form onSubmit={handleFormSubmit} className="space-y-8">

                {/* Basic info */}
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Issue Title</label>
                    <input
                      type="text"
                      required
                      placeholder="E.g., Large pothole on main road"
                      className="w-full rounded-xl px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 outline-none focus:border-[#00C853] focus:ring-1 focus:ring-[#00C853] transition"
                      value={formData.title}
                      onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Provide a description of the civic problem..."
                      className="w-full rounded-xl px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 outline-none focus:border-[#00C853] focus:ring-1 focus:ring-[#00C853] transition resize-none"
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Phone Number</label>
                      <input
                        type="tel"
                        placeholder="Your mobile phone"
                        className="w-full rounded-xl px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 outline-none focus:border-[#00C853] focus:ring-1 focus:ring-[#00C853] transition"
                        value={formData.phone}
                        onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
                      <input
                        type="email"
                        required
                        placeholder="yourmail@gmail.com"
                        className="w-full rounded-xl px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 outline-none focus:border-[#00C853] focus:ring-1 focus:ring-[#00C853] transition"
                        value={formData.email}
                        onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>

                {/* Step 1: Camera + Audio capture */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-[#00C853] text-xs font-bold">1</span>
                    <h4 className="font-semibold text-slate-700 dark:text-slate-300 text-sm tracking-wide uppercase">Capture Evidence</h4>
                  </div>
                  <MediaCapture
                    onPhotoCapture={(blob) => setPhotoCapture(blob)}
                    onAudioCapture={(blob) => setAudioBlob(blob)}
                  />
                </div>

                {/* Step 2: Drag-and-drop file upload (fallback) */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-[#00C853] text-xs font-bold">2</span>
                    <h4 className="font-semibold text-slate-700 dark:text-slate-300 text-sm tracking-wide uppercase">Upload Image (optional fallback)</h4>
                  </div>
                  <FileUpload onFileSelect={(file) => setPhotoUpload(file)} />
                </div>

                {/* Step 3: Severity slider */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-[#00C853] text-xs font-bold">3</span>
                    <h4 className="font-semibold text-slate-700 dark:text-slate-300 text-sm tracking-wide uppercase">Severity Rating</h4>
                  </div>
                  <SeveritySlider value={severity} onChange={(val) => setSeverity(val)} />
                </div>

                {/* Step 4: GPS Location picker */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-50 text-[#00C853] text-xs font-bold">4</span>
                    <h4 className="font-semibold text-slate-700 dark:text-slate-300 text-sm tracking-wide uppercase">Pin Location</h4>
                  </div>
                  <LocationPicker
                    ref={locationPickerRef}
                    onLocationChange={(loc) => setCoords(loc)}
                  />
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="notify"
                    className="w-4 h-4 text-[#00C853] focus:ring-[#00C853] border-slate-300 rounded"
                    checked={formData.notifyByEmail}
                    onChange={(e) => setFormData(prev => ({ ...prev, notifyByEmail: e.target.checked }))}
                  />
                  <label htmlFor="notify" className="text-sm text-slate-600 dark:text-slate-400 font-semibold select-none cursor-pointer">
                    Notify me by email on updates
                  </label>
                </div>

                <button
                  type="submit"
                  id="issue-submit-btn"
                  disabled={submitLoading}
                  className="w-full bg-[#00C853] hover:bg-[#00B24A] text-white py-3.5 rounded-xl font-bold transition shadow-md shadow-emerald-500/10 flex items-center justify-center gap-2"
                >
                  {submitLoading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <Plus className="w-5 h-5" />
                      <span>Submit Report</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}


          {/* Tab 3: Profile Detail */}
          {activeTab === "profile" && (
            <div className="max-w-2xl mx-auto bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm animate-fade-slide-up space-y-6">
              <div className="flex items-center gap-6 pb-6 border-b border-slate-100 dark:border-slate-900">
                {user?.imageUrl ? (
                  <img src={user.imageUrl} alt="Profile" className="w-20 h-20 rounded-full border border-slate-200" />
                ) : (
                  <div className="w-20 h-20 bg-[#00C853] rounded-full flex items-center justify-center font-bold text-white text-3xl">
                    {user?.firstName?.[0] || "C"}
                  </div>
                )}
                <div>
                  <h3 className="text-2xl font-bold">{user?.fullName || "Citizen Account"}</h3>
                  <p className="text-slate-400 text-sm mt-0.5">Citizen Profile</p>
                </div>
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex justify-between items-center py-3 border-b border-slate-50 dark:border-slate-900">
                  <span className="font-semibold text-slate-400 flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-slate-500" /> First Name
                  </span>
                  <span>{user?.firstName || "Citizen"}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-slate-50 dark:border-slate-900">
                  <span className="font-semibold text-slate-400 flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-slate-500" /> Last Name
                  </span>
                  <span>{user?.lastName || "User"}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-slate-50 dark:border-slate-900">
                  <span className="font-semibold text-slate-400 flex items-center gap-2">
                    <Mail className="w-4 h-4 text-slate-500" /> Email Address
                  </span>
                  <span>{user?.primaryEmailAddress?.emailAddress || "citizen@civiclens.org"}</span>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Settings */}
          {activeTab === "settings" && (
            <div className="max-w-2xl mx-auto bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm animate-fade-slide-up space-y-6">
              <div>
                <h3 className="text-xl font-bold">Preferences</h3>
                <p className="text-slate-400 text-sm mt-1">Configure your personal platform options</p>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-900">
                <div className="flex items-center justify-between py-4">
                  <div>
                    <p className="font-semibold">Dark Theme Mode</p>
                    <p className="text-xs text-slate-400">Toggle dark visual mode on or off</p>
                  </div>
                  <Switch />
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
};

export default UserDashboard;