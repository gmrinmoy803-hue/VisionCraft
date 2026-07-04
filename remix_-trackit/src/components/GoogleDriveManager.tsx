import React, { useState, useEffect, useRef } from "react";
import { 
  Folder, 
  File, 
  Upload, 
  Trash2, 
  Plus, 
  Search, 
  LogOut, 
  ArrowLeft, 
  CheckCircle, 
  RefreshCw, 
  ExternalLink, 
  FileText, 
  Cloud, 
  Database, 
  AlertTriangle,
  FolderPlus,
  Loader2
} from "lucide-react";
import { 
  googleSignIn, 
  googleLogout, 
  initAuth, 
  listDriveFiles, 
  uploadFileToDrive, 
  deleteFileFromDrive, 
  createFolderInDrive, 
  DriveFile 
} from "../lib/googleDriveService";
import { User } from "firebase/auth";

interface GoogleDriveManagerProps {
  employeeDocuments: string[];
  onAttachDocument: (documentName: string) => void;
  triggerToast: (msg: string) => void;
}

export default function GoogleDriveManager({
  employeeDocuments,
  onAttachDocument,
  triggerToast
}: GoogleDriveManagerProps) {
  // Authentication states
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  // File explorer states
  const [files, setFiles] = useState<DriveFile[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [folderHistory, setFolderHistory] = useState<{ id: string; name: string }[]>([
    { id: "root", name: "My Drive" }
  ]);
  const currentFolder = folderHistory[folderHistory.length - 1];

  // UI action states
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);

  const [deleteCandidate, setDeleteCandidate] = useState<DriveFile | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // File Upload states
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize Auth on Mount
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setGoogleUser(user);
        setAccessToken(token);
        setIsInitializing(false);
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
        setIsInitializing(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // Fetch files when folder or token changes
  useEffect(() => {
    if (accessToken) {
      fetchFiles();
    }
  }, [accessToken, currentFolder.id]);

  const fetchFiles = async (query: string = searchQuery) => {
    if (!accessToken) return;
    setIsLoadingFiles(true);
    try {
      const fetched = await listDriveFiles(accessToken, query, currentFolder.id);
      setFiles(fetched);
    } catch (err: any) {
      console.error(err);
      triggerToast(`Failed to load files: ${err.message || err}`);
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFiles(searchQuery);
  };

  const handleLogin = async () => {
    setIsAuthenticating(true);
    try {
      const result = await googleSignIn();
      if (result) {
        setGoogleUser(result.user);
        setAccessToken(result.accessToken);
        triggerToast("Google Drive connected successfully!");
      }
    } catch (err: any) {
      console.error(err);
      triggerToast(`Authentication failed: ${err.message || err}`);
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleLogout = async () => {
    try {
      await googleLogout();
      setGoogleUser(null);
      setAccessToken(null);
      setFiles([]);
      setFolderHistory([{ id: "root", name: "My Drive" }]);
      triggerToast("Google Drive disconnected.");
    } catch (err: any) {
      triggerToast("Error disconnecting Google account.");
    }
  };

  // Navigation handlers
  const handleFolderClick = (folder: DriveFile) => {
    setFolderHistory(prev => [...prev, { id: folder.id, name: folder.name }]);
    setSearchQuery("");
  };

  const handleBreadcrumbClick = (index: number) => {
    setFolderHistory(prev => prev.slice(0, index + 1));
    setSearchQuery("");
  };

  // Folder creation
  const handleCreateFolder = async () => {
    if (!accessToken || !newFolderName.trim()) return;
    setIsCreatingFolder(true);
    try {
      await createFolderInDrive(accessToken, newFolderName.trim(), currentFolder.id);
      triggerToast(`Folder "${newFolderName}" created successfully.`);
      setNewFolderName("");
      setShowFolderModal(false);
      fetchFiles();
    } catch (err: any) {
      triggerToast(`Failed to create folder: ${err.message || err}`);
    } finally {
      setIsCreatingFolder(false);
    }
  };

  // File Upload Handlers
  const handleUploadFile = async (selectedFile: File) => {
    if (!accessToken) return;
    setIsUploading(true);
    triggerToast(`Uploading "${selectedFile.name}" to Google Drive...`);
    try {
      const uploaded = await uploadFileToDrive(accessToken, selectedFile, currentFolder.id);
      triggerToast(`"${uploaded.name}" uploaded successfully!`);
      fetchFiles();
    } catch (err: any) {
      triggerToast(`Upload failed: ${err.message || err}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      handleUploadFile(droppedFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      handleUploadFile(selected);
    }
  };

  // Delete Action (with explicit confirmation dialog/modal)
  const initiateDelete = (file: DriveFile) => {
    setDeleteCandidate(file);
  };

  const confirmDelete = async () => {
    if (!accessToken || !deleteCandidate) return;
    setIsDeleting(true);
    try {
      await deleteFileFromDrive(accessToken, deleteCandidate.id);
      triggerToast(`Deleted "${deleteCandidate.name}" from Google Drive.`);
      setDeleteCandidate(null);
      fetchFiles();
    } catch (err: any) {
      triggerToast(`Failed to delete item: ${err.message || err}`);
    } finally {
      setIsDeleting(false);
    }
  };

  // Import to Onboarding Documents helper
  const handleImportToHR = (file: DriveFile) => {
    if (employeeDocuments.includes(file.name)) {
      triggerToast(`"${file.name}" is already linked to your HR documents.`);
      return;
    }
    onAttachDocument(file.name);
    triggerToast(`Linked "${file.name}" as an onboarding document!`);
  };

  // Helper to format file size
  const formatSize = (bytesStr?: string) => {
    if (!bytesStr) return "N/A";
    const bytes = parseInt(bytesStr, 10);
    if (isNaN(bytes)) return "N/A";
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  if (isInitializing) {
    return (
      <div className="bg-white rounded-2xl border border-border-gray p-8 flex flex-col items-center justify-center min-h-[300px]">
        <Loader2 className="w-8 h-8 text-primary-orange animate-spin mb-3" />
        <p className="text-xs text-slate-gray font-medium">Initializing Google connection...</p>
      </div>
    );
  }

  // Not logged in UI
  if (!googleUser || !accessToken) {
    return (
      <div className="bg-white rounded-2xl border border-border-gray p-8 text-center max-w-lg mx-auto shadow-sm">
        <div className="w-16 h-16 rounded-2xl bg-primary-tint flex items-center justify-center mx-auto mb-4">
          <Cloud size={32} className="text-primary-dark" />
        </div>
        <h2 className="font-serif text-lg font-bold text-ink">Connect Google Drive Workspace</h2>
        <p className="text-xs text-slate-gray mt-1.5 mb-6 leading-relaxed">
          Link your Google Account securely to explore company templates, upload required identification, contracts, or backing up your onboarded files directly to your cloud drive.
        </p>

        {/* Official-like Google Sign In Button */}
        <button
          onClick={handleLogin}
          disabled={isAuthenticating}
          className="inline-flex items-center gap-3 bg-white hover:bg-neutral-tint text-slate-gray font-bold text-xs border border-border-gray px-5 py-3 rounded-2xl shadow-sm transition-all cursor-pointer hover:scale-102"
        >
          {isAuthenticating ? (
            <Loader2 className="w-4 h-4 animate-spin text-slate-gray" />
          ) : (
            <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-4 h-4">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
            </svg>
          )}
          <span>{isAuthenticating ? "Connecting..." : "Connect Google Drive Account"}</span>
        </button>
      </div>
    );
  }

  // Active File Explorer UI
  return (
    <div className="space-y-6">
      {/* Connected Account & Header */}
      <div className="bg-white rounded-2xl border border-border-gray p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {googleUser.photoURL ? (
            <img src={googleUser.photoURL} alt="" className="w-10 h-10 rounded-full object-cover border border-border-gray" referrerPolicy="no-referrer" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-teal-tint text-teal-dark font-bold text-sm flex items-center justify-center">
              {googleUser.displayName?.slice(0, 2).toUpperCase() || "GD"}
            </div>
          )}
          <div>
            <h3 className="font-serif font-bold text-sm text-ink flex items-center gap-2">
              Google Drive Active
              <span className="inline-block w-2 h-2 rounded-full bg-teal-brand animate-pulse"></span>
            </h3>
            <p className="text-xs text-slate-gray">{googleUser.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => fetchFiles()}
            className="p-2 border border-border-gray hover:bg-neutral-tint text-slate-gray rounded-xl transition-all cursor-pointer"
            title="Refresh Files"
          >
            <RefreshCw size={14} className={isLoadingFiles ? "animate-spin" : ""} />
          </button>
          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-border-gray hover:bg-coral-tint/30 text-slate-gray hover:text-red-600 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            <LogOut size={13} />
            <span>Disconnect</span>
          </button>
        </div>
      </div>

      {/* Explorer Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Left Control Panel: Drag Drop Upload */}
        <div className="lg:col-span-1 space-y-5">
          {/* Quick Actions */}
          <div className="bg-white rounded-2xl border border-border-gray p-4 shadow-xs">
            <h4 className="text-[10px] font-bold text-slate-light tracking-wider uppercase mb-3">Workspace Controls</h4>
            <div className="space-y-2">
              <button
                onClick={() => setShowFolderModal(true)}
                className="w-full flex items-center justify-center gap-2 py-2 bg-paper hover:bg-neutral-tint text-ink border border-border-gray rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                <FolderPlus size={14} className="text-primary-orange" />
                <span>New Folder</span>
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 py-2 bg-linear-to-br from-primary-orange to-primary-dark text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                <Upload size={14} />
                <span>Upload File</span>
              </button>
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          </div>

          {/* Drag and Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`rounded-2xl border-2 border-dashed p-6 text-center transition-all flex flex-col items-center justify-center ${
              isDragging
                ? "border-primary-orange bg-primary-tint/20 scale-102"
                : "border-border-gray hover:border-slate-light bg-white"
            } ${isUploading ? "opacity-60 pointer-events-none" : ""}`}
          >
            {isUploading ? (
              <>
                <Loader2 className="w-8 h-8 text-primary-orange animate-spin mb-2" />
                <p className="text-xs font-bold text-ink">Uploading file...</p>
                <p className="text-[10px] text-slate-light mt-0.5">Contacting Google services</p>
              </>
            ) : (
              <>
                <Upload size={24} className="text-slate-light mb-2 animate-bounce" />
                <p className="text-xs font-bold text-ink">Drag documents here</p>
                <p className="text-[10px] text-slate-gray mt-1 leading-relaxed">
                  Support any file format. Uploads instantly to <strong className="text-primary-orange">{currentFolder.name}</strong>.
                </p>
              </>
            )}
          </div>

          {/* Linked Local Registry Sync Info */}
          <div className="bg-neutral-tint/40 border border-border-gray/50 rounded-2xl p-4 text-xs text-slate-gray space-y-3">
            <h4 className="font-bold text-ink text-xs flex items-center gap-1.5">
              <Database size={14} className="text-teal-brand" />
              <span>HR Document Linker</span>
            </h4>
            <p className="text-[11px] leading-relaxed">
              Import high-resolution digital credentials straight from Google Drive. Simply click the checkmark symbol on any compatible document in your cloud explorer to add it to your local Onboarding Records.
            </p>
            <div className="bg-white p-2.5 rounded-xl border border-border-gray/30 space-y-1.5">
              <span className="text-[10px] font-bold text-slate-light block uppercase tracking-wider">Active HR Records ({employeeDocuments.length})</span>
              {employeeDocuments.length === 0 ? (
                <span className="text-[11px] text-slate-light block italic">No records attached yet.</span>
              ) : (
                <div className="space-y-1 max-h-[80px] overflow-y-auto pr-1 font-mono text-[10px] text-ink">
                  {employeeDocuments.map((doc, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 py-0.5 border-b border-border-gray/20 last:border-0">
                      <FileText size={10} className="text-[#7EE0D3]" />
                      <span className="truncate">{doc}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Explorer Window: Explorer Browser */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-border-gray p-5 shadow-xs flex flex-col justify-between min-h-[420px]">
          <div>
            {/* Folder Header Breadcrumb & Search bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border-gray pb-4 mb-4 gap-3">
              {/* Breadcrumb links */}
              <div className="flex items-center gap-1.5 text-xs text-slate-gray flex-wrap font-bold">
                {folderHistory.map((folder, index) => (
                  <React.Fragment key={folder.id}>
                    {index > 0 && <span className="text-slate-light">/</span>}
                    <button
                      onClick={() => handleBreadcrumbClick(index)}
                      className={`hover:text-ink cursor-pointer ${
                        index === folderHistory.length - 1 ? "text-ink font-serif text-sm font-bold" : ""
                      }`}
                    >
                      {folder.name}
                    </button>
                  </React.Fragment>
                ))}
              </div>

              {/* Instant Search Bar */}
              <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-60">
                <input
                  type="text"
                  placeholder="Search current folder..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-paper text-xs text-ink border border-border-gray rounded-xl pl-9 pr-3 py-2 outline-hidden focus:border-primary-orange"
                />
                <button type="submit" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-light hover:text-slate-gray">
                  <Search size={14} />
                </button>
              </form>
            </div>

            {/* Main items grid */}
            {isLoadingFiles ? (
              <div className="flex flex-col items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-primary-orange animate-spin mb-2" />
                <p className="text-xs text-slate-gray">Contacting cloud index files...</p>
              </div>
            ) : files.length === 0 ? (
              <div className="text-center py-20 text-slate-light text-xs">
                <Folder size={36} className="mx-auto text-slate-light/50 mb-2" />
                <p className="font-semibold">No files or folders found</p>
                <p className="text-[10px] text-slate-gray mt-1">This directory is empty or fits no search queries.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4.5">
                {files.map((file) => {
                  const isFolder = file.mimeType === "application/vnd.google-apps.folder";
                  return (
                    <div
                      key={file.id}
                      className="border border-border-gray rounded-2xl p-4 shadow-2xs hover:shadow-xs hover:border-slate-light transition-all flex flex-col justify-between bg-paper/20 group"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`p-2.5 rounded-xl shrink-0 ${
                          isFolder ? "bg-amber-tint text-amber-brand" : "bg-blue-tint text-blue-brand"
                        }`}>
                          {isFolder ? <Folder size={20} /> : <File size={20} />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h5 
                            className={`text-xs font-bold text-ink truncate leading-tight ${
                              isFolder ? "cursor-pointer hover:underline" : ""
                            }`}
                            onClick={() => isFolder && handleFolderClick(file)}
                          >
                            {file.name}
                          </h5>
                          <span className="text-[10px] text-slate-light block mt-0.5">
                            {isFolder ? "Folder" : formatSize(file.size)}
                          </span>
                          {!isFolder && file.modifiedTime && (
                            <span className="text-[9px] text-slate-light block">
                              Modified {new Date(file.modifiedTime).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Item Actions Drawer */}
                      <div className="flex items-center justify-between border-t border-border-gray/30 pt-3.5 mt-4">
                        {file.webViewLink ? (
                          <a
                            href={file.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-gray hover:text-ink transition-colors"
                          >
                            <ExternalLink size={11} />
                            <span>Preview</span>
                          </a>
                        ) : (
                          <span />
                        )}

                        <div className="flex items-center gap-2 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                          {/* Attach to HR Docs button */}
                          {!isFolder && (
                            <button
                              onClick={() => handleImportToHR(file)}
                              className="p-1.5 rounded-lg border border-border-gray bg-white hover:border-teal-brand hover:bg-teal-tint text-slate-gray hover:text-teal-dark cursor-pointer transition-colors"
                              title="Link to TrackIt HR Documents"
                            >
                              <CheckCircle size={12} />
                            </button>
                          )}

                          {/* Delete Item button */}
                          <button
                            onClick={() => initiateDelete(file)}
                            className="p-1.5 rounded-lg border border-border-gray bg-white hover:border-coral-brand hover:bg-coral-tint text-slate-gray hover:text-coral-brand cursor-pointer transition-colors"
                            title="Delete file"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom Summary Bar */}
          <div className="border-t border-border-gray pt-4 mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-gray">
            <p>
              Double-click or select a folder title to go deeper. Root directories allow storage backups.
            </p>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-teal-brand"></span>
              <span className="font-bold text-ink">Google API Status Active</span>
            </div>
          </div>
        </div>

      </div>

      {/* CREATE FOLDER MODAL */}
      {showFolderModal && (
        <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-sm w-full rounded-2xl p-5 border border-border-gray shadow-2xl">
            <h3 className="font-serif font-bold text-lg text-ink flex items-center gap-2">
              <FolderPlus size={20} className="text-primary-orange" />
              <span>Create New Folder</span>
            </h3>
            <p className="text-xs text-slate-gray mt-1 mb-4">
              Create a child folder inside <strong className="text-ink">{currentFolder.name}</strong> directory index.
            </p>

            <input
              type="text"
              placeholder="Folder Name..."
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              className="w-full bg-paper text-xs text-ink border border-border-gray rounded-xl px-3 py-2.5 outline-hidden focus:border-primary-orange mb-4"
              autoFocus
            />

            <div className="flex gap-3">
              <button
                onClick={() => { setShowFolderModal(false); setNewFolderName(""); }}
                className="flex-1 py-2 rounded-xl border border-border-gray text-xs font-semibold hover:bg-neutral-tint cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateFolder}
                disabled={isCreatingFolder || !newFolderName.trim()}
                className="flex-1 py-2 bg-linear-to-br from-primary-orange to-primary-dark text-white rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {isCreatingFolder ? "Creating..." : "Create Folder"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL - STYLED ACCORDING TO USER DESTRUCTIVE OPERATIONS MANDATE */}
      {deleteCandidate && (
        <div className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-sm w-full rounded-2xl p-6 border border-border-gray shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-coral-tint text-coral-brand mx-auto flex items-center justify-center mb-3">
              <AlertTriangle size={22} />
            </div>
            <h3 className="font-serif font-bold text-lg text-ink">
              Delete "{deleteCandidate.name}"?
            </h3>
            <p className="text-xs text-slate-gray mt-1 leading-relaxed">
              Are you sure you want to delete this {deleteCandidate.mimeType === "application/vnd.google-apps.folder" ? "folder and all its contents" : "file"}? This action permanently modifies your Google Drive data and cannot be undone.
            </p>
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => setDeleteCandidate(null)}
                className="flex-1 py-2 rounded-xl border border-border-gray text-xs font-semibold hover:bg-neutral-tint cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={isDeleting}
                className="flex-1 py-2 rounded-xl bg-linear-to-br from-coral-brand to-red-600 text-white text-xs font-semibold cursor-pointer shadow-md shadow-red-500/10 disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Permanently Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
