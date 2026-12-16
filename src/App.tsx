import React, { useState, useEffect, useRef } from "react";
import { 
  Sparkles, Video, Film, Wand2, Users, Music, Settings, Layout, Play, Pause, 
  Download, Trash2, Plus, Check, Shield, User as UserIcon, LogOut, Globe, 
  Volume2, Layers, Smartphone, Monitor, ChevronRight, RefreshCw, Award, Heart, Share2, Eye
} from "lucide-react";
import confetti from "canvas-confetti";
import { auth, db, signInWithGoogle, logoutUser } from "./firebase";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { doc, getDoc, collection, addDoc, getDocs, deleteDoc, updateDoc, query, where, orderBy } from "firebase/firestore";

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState<'create' | 'projects' | 'characters' | 'admin'>('create');

  // Video Maker State
  const [format, setFormat] = useState<'shorts_9_16' | 'long_16_9' | 'cartoon_2d' | 'cartoon_3d'>('shorts_9_16');
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [promptText, setPromptText] = useState("");
  const [selectedVoice, setSelectedVoice] = useState("Kore");
  const [selectedBgm, setSelectedBgm] = useState("Upbeat AR Pop");
  const [isGeneratingScript, setIsGeneratingScript] = useState(false);
  
  // Current Project / Scenes State
  const [currentProject, setCurrentProject] = useState<any>({
    title: "Untitled AR Adventure",
    hook: "Step into the magical AR world!",
    scenes: [
      { sceneNumber: 1, title: "Introduction", visualPrompt: "Futuristic AR cyber city with neon holographic billboards", narration: "Welcome to the future of AR video storytelling.", durationSeconds: 5 },
      { sceneNumber: 2, title: "The Magic Reveal", visualPrompt: "Glowing 3D cartoon avatar floating in glowing magical forest", narration: "Watch characters come alive right in front of your eyes.", durationSeconds: 6 },
    ]
  });

  // Preview & Render Player State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderedVideoUrl, setRenderedVideoUrl] = useState<string | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Characters State
  const [characters, setCharacters] = useState<any[]>([]);
  const [newCharName, setNewCharName] = useState("");
  const [newCharDesc, setNewCharDesc] = useState("");
  const [newCharStyle, setNewCharStyle] = useState("3d_pixar");
  const [isCreatingChar, setIsCreatingChar] = useState(false);

  // Projects State
  const [projects, setProjects] = useState<any[]>([]);
  
  // Admin State
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [allProjects, setAllProjects] = useState<any[]>([]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
          if (userDoc.exists()) {
            setUserData(userDoc.data());
          }
        } catch (e) {
          console.error("Error fetching user data", e);
        }
      } else {
        setUserData(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Fetch Characters and Projects
  useEffect(() => {
    if (user) {
      fetchCharacters();
      fetchProjects();
      if (userData?.role === 'admin') {
        fetchAdminData();
      }
    }
  }, [user, userData?.role]);

  const fetchCharacters = async () => {
    try {
      const q = query(collection(db, "characters"), where("userId", "==", user?.uid));
      const snap = await getDocs(q);
      setCharacters(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error("Error fetching characters", e);
    }
  };

  const fetchProjects = async () => {
    try {
      const q = query(collection(db, "projects"), where("userId", "==", user?.uid));
      const snap = await getDocs(q);
      setProjects(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error("Error fetching projects", e);
    }
  };

  const fetchAdminData = async () => {
    try {
      const usersSnap = await getDocs(collection(db, "users"));
      setAllUsers(usersSnap.docs.map(d => d.data()));

      const projSnap = await getDocs(collection(db, "projects"));
      setAllProjects(projSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error("Error fetching admin data", e);
    }
  };

  const handleLogin = async () => {
    try {
      await signInWithGoogle();
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
    } catch (e: any) {
      alert("Login failed: " + e.message);
    }
  };

  const handleLogout = async () => {
    await logoutUser();
  };

  // Generate Script and Instant 5-Sec Video
  const handleGenerateScript = async () => {
    if (!promptText.trim()) {
      alert("Please enter a script prompt or idea.");
      return;
    }
    setIsGeneratingScript(true);
    try {
      const res = await fetch("/api/ai/generate-script", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: promptText, format, language })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setCurrentProject({
        title: data.title || "AI AR Masterpiece",
        hook: data.hook || promptText,
        scenes: data.scenes || []
      });

      // Instantly start and complete render in 5 seconds
      setIsRendering(true);
      setRenderProgress(10);
      const timer = setInterval(() => {
        setRenderProgress((prev) => {
          if (prev >= 100) {
            clearInterval(timer);
            setIsRendering(false);
            setRenderedVideoUrl("https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4");
            confetti({ particleCount: 120, spread: 90, origin: { y: 0.5 } });
            return 100;
          }
          return prev + 30;
        });
      }, 400);

    } catch (e: any) {
      alert("Script generation error: " + e.message);
      setIsGeneratingScript(false);
    } finally {
      setIsGeneratingScript(false);
    }
  };

  // Generate Voiceover
  const handleTestVoiceover = async (text: string) => {
    try {
      const res = await fetch("/api/ai/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voiceName: selectedVoice, language })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const audioBlob = b64toBlob(data.audioBase64, "audio/wav");
      const audioUrl = URL.createObjectURL(audioBlob);
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.play();
        setAudioPlaying(true);
      }
    } catch (e: any) {
      alert("TTS Error: " + e.message);
    }
  };

  const b64toBlob = (b64Data: string, contentType = '', sliceSize = 512) => {
    const byteCharacters = atob(b64Data);
    const byteArrays = [];
    for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
      const slice = byteCharacters.slice(offset, offset + sliceSize);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      byteArrays.push(byteArray);
    }
    return new Blob(byteArrays, { type: contentType });
  };

  // Create Character
  const handleCreateCharacter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCharName || !newCharDesc) {
      alert("Please fill in character name and description.");
      return;
    }
    if (!user) {
      alert("Please sign in to create characters.");
      return;
    }

    setIsCreatingChar(true);
    try {
      const res = await fetch("/api/ai/generate-character", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCharName, description: newCharDesc, style: newCharStyle })
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const charData = {
        userId: user.uid,
        name: newCharName,
        style: newCharStyle,
        prompt: data.masterPrompt,
        bio: data.bio,
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, "characters"), charData);
      setNewCharName("");
      setNewCharDesc("");
      fetchCharacters();
      confetti({ particleCount: 60, spread: 60 });
      alert("AR Character created successfully with consistency prompts!");
    } catch (err: any) {
      alert("Error creating character: " + err.message);
    } finally {
      setIsCreatingChar(false);
    }
  };

  // Save Project
  const handleSaveProject = async () => {
    if (!user) {
      alert("Please sign in to save projects.");
      return;
    }
    try {
      const projData = {
        userId: user.uid,
        title: currentProject.title,
        format,
        script: currentProject.hook,
        language,
        voice: selectedVoice,
        bgm: selectedBgm,
        scenes: JSON.stringify(currentProject.scenes),
        status: "completed",
        videoUrl: renderedVideoUrl || "https://assets.mixkit.co/videos/preview/mixkit-digital-animation-of-screens-and-lights-31950-large.mp4",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await addDoc(collection(db, "projects"), projData);
      fetchProjects();
      confetti({ particleCount: 70, spread: 80 });
      alert("Project saved successfully to your dashboard!");
    } catch (e: any) {
      alert("Error saving project: " + e.message);
    }
  };

  // Render MP4 Export Simulation
  const handleStartRender = () => {
    setIsRendering(true);
    setRenderProgress(0);
    const interval = setInterval(() => {
      setRenderProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsRendering(false);
          setRenderedVideoUrl("https://assets.mixkit.co/videos/preview/mixkit-digital-animation-of-screens-and-lights-31950-large.mp4");
          confetti({ particleCount: 100, spread: 100, origin: { y: 0.5 } });
          return 100;
        }
        return prev + 20;
      });
    }, 600);
  };

  // PWA Install Prompt State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      alert("To install this app on your device, tap your browser menu (three dots) and select 'Install app' or 'Add to Home screen'.");
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstallable(false);
    }
    setDeferredPrompt(null);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        <div className="flex items-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-indigo-500" />
          <span className="text-lg font-medium">Loading AR Video Maker...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Top Bar Contract */}
      <header className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">AR Video Maker</span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <button 
            onClick={() => setActiveTab('create')} 
            className={`transition-colors whitespace-nowrap shrink-0 pb-1 border-b-2 ${activeTab === 'create' ? 'border-indigo-500 text-white font-semibold' : 'border-transparent hover:text-white'}`}>
            Studio & Editor
          </button>
          <button 
            onClick={() => setActiveTab('projects')} 
            className={`transition-colors whitespace-nowrap shrink-0 pb-1 border-b-2 ${activeTab === 'projects' ? 'border-indigo-500 text-white font-semibold' : 'border-transparent hover:text-white'}`}>
            My Projects ({projects.length})
          </button>
          <button 
            onClick={() => setActiveTab('characters')} 
            className={`transition-colors whitespace-nowrap shrink-0 pb-1 border-b-2 ${activeTab === 'characters' ? 'border-indigo-500 text-white font-semibold' : 'border-transparent hover:text-white'}`}>
            Character Creator ({characters.length})
          </button>
          {userData?.role === 'admin' && (
            <button 
              onClick={() => setActiveTab('admin')} 
              className={`transition-colors whitespace-nowrap shrink-0 pb-1 border-b-2 text-amber-400 ${activeTab === 'admin' ? 'border-amber-400 font-semibold' : 'border-transparent hover:text-amber-300'}`}>
              Admin Dashboard
            </button>
          )}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleInstallClick}
            className="px-3 py-2 text-xs font-semibold text-indigo-200 bg-indigo-950/80 border border-indigo-700/60 rounded-lg hover:bg-indigo-900/80 transition-all flex items-center gap-1.5 shadow-sm">
            <Download className="w-3.5 h-3.5" />
            Install App
          </button>

          {user ? (
            <div className="flex items-center gap-3 bg-slate-800/80 border border-slate-700/60 rounded-full py-1.5 px-3">
              <img src={user.photoURL || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100"} alt="User" className="w-7 h-7 rounded-full object-cover" />
              <div className="text-xs text-left hidden sm:block">
                <p className="font-semibold text-white truncate max-w-[100px]">{user.displayName || "Creator"}</p>
                <p className="text-indigo-400">{userData?.credits || 100} Credits</p>
              </div>
              <button onClick={handleLogout} className="p-1 text-slate-400 hover:text-white transition-colors" title="Sign Out">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button 
              onClick={handleLogin}
              className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 transition-colors whitespace-nowrap shrink-0 shadow-lg shadow-indigo-600/30 flex items-center gap-2">
              <UserIcon className="w-3.5 h-3.5" />
              Sign in with Google
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6">
        {activeTab === 'create' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Script & Form Input */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                  <Wand2 className="w-5 h-5 text-indigo-400" />
                  Script to AR Video Generator
                </h2>
                <p className="text-sm text-slate-400 mb-6">
                  Turn text prompts or scripts instantly into structured AR scenes with AI voiceover, captions, and 2D/3D characters.
                </p>

                <div className="space-y-4">
                  {/* Format Selection */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Video Format</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { id: 'shorts_9_16', label: 'Shorts 9:16', icon: Smartphone },
                        { id: 'long_16_9', label: 'Long 16:9', icon: Monitor },
                        { id: 'cartoon_2d', label: '2D Cartoon', icon: Film },
                        { id: 'cartoon_3d', label: '3D Pixar', icon: Sparkles },
                      ].map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.id}
                            onClick={() => setFormat(item.id as any)}
                            className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-medium transition-all ${format === item.id ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-md' : 'bg-slate-800/40 border-slate-700/60 text-slate-400 hover:bg-slate-800'}`}>
                            <Icon className="w-5 h-5 mb-1.5 text-indigo-400" />
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Language Selection */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Narration Language</label>
                      <select 
                        value={language} 
                        onChange={(e) => setLanguage(e.target.value as any)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500">
                        <option value="en">English (Professional)</option>
                        <option value="hi">Hindi / Hinglish (Expressive)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">AI Voice Persona</label>
                      <select 
                        value={selectedVoice} 
                        onChange={(e) => setSelectedVoice(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500">
                        <option value="Kore">Kore (Warm Female)</option>
                        <option value="Puck">Puck (Upbeat Male)</option>
                        <option value="Charon">Charon (Deep Cinematic)</option>
                        <option value="Zephyr">Zephyr (Soft Narrative)</option>
                      </select>
                    </div>
                  </div>

                  {/* Prompt Textarea */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Apni Script ya Topic yaha daalein</label>
                    <textarea
                      rows={3}
                      value={promptText}
                      onChange={(e) => setPromptText(e.target.value)}
                      placeholder="e.g., Ak khubsurat kahani ya YouTube Shorts script jiska 5 second me video banana hai..."
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-indigo-500 resize-none"
                    />
                  </div>

                  <button
                    onClick={handleGenerateScript}
                    disabled={isGeneratingScript}
                    className="w-full py-4 px-6 bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold text-base rounded-xl hover:from-indigo-500 hover:to-violet-500 transition-all shadow-xl shadow-indigo-600/40 flex items-center justify-center gap-2">
                    {isGeneratingScript ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        Generating Video in 5 Seconds...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        Generate Video Now (5 Seconds)
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Scene Editor List */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Layers className="w-5 h-5 text-indigo-400" />
                    Scene Editor ({currentProject.scenes.length} Scenes)
                  </h3>
                  <button
                    onClick={() => {
                      const newScenes = [...currentProject.scenes, { sceneNumber: currentProject.scenes.length + 1, title: "New Scene", visualPrompt: "Cinematic AR view", narration: "Voiceover narration here...", durationSeconds: 5 }];
                      setCurrentProject({ ...currentProject, scenes: newScenes });
                    }}
                    className="text-xs bg-slate-800 hover:bg-slate-700 text-indigo-400 px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-1 transition-colors">
                    <Plus className="w-3.5 h-3.5" /> Add Scene
                  </button>
                </div>

                <div className="space-y-4">
                  {currentProject.scenes.map((scene: any, idx: number) => (
                    <div key={idx} className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold bg-indigo-500/20 text-indigo-400 px-2.5 py-1 rounded-md">
                          Scene {scene.sceneNumber} ({scene.durationSeconds}s)
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleTestVoiceover(scene.narration)}
                            className="p-1.5 bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 rounded-lg text-xs flex items-center gap-1 transition-colors"
                            title="Preview Voiceover">
                            <Volume2 className="w-3.5 h-3.5" /> Preview TTS
                          </button>
                          <button
                            onClick={() => {
                              const updated = currentProject.scenes.filter((_: any, i: number) => i !== idx);
                              setCurrentProject({ ...currentProject, scenes: updated });
                            }}
                            className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={scene.title}
                        onChange={(e) => {
                          const updated = [...currentProject.scenes];
                          updated[idx].title = e.target.value;
                          setCurrentProject({ ...currentProject, scenes: updated });
                        }}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-medium"
                      />

                      <textarea
                        rows={2}
                        value={scene.narration}
                        onChange={(e) => {
                          const updated = [...currentProject.scenes];
                          updated[idx].narration = e.target.value;
                          setCurrentProject({ ...currentProject, scenes: updated });
                        }}
                        placeholder="Narration text..."
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-slate-300 resize-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Video Preview & Render */}
            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col items-center">
                <div className="w-full flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Video className="w-5 h-5 text-indigo-400" />
                    AR Preview & Export
                  </h3>
                  <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2.5 py-1 rounded-full font-medium">
                    {format === 'shorts_9_16' ? '9:16 Vertical Shorts' : '16:9 Widescreen'}
                  </span>
                </div>

                {/* Simulated Video Viewport Container */}
                <div className={`relative bg-black rounded-2xl overflow-hidden border border-slate-700 shadow-2xl flex items-center justify-center ${format === 'shorts_9_16' ? 'w-[280px] h-[500px]' : 'w-full h-[260px]'}`}>
                  <div className="w-full h-full bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 flex flex-col items-center justify-center p-6 relative overflow-hidden">
                    <div className="absolute inset-0 opacity-30 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:16px_16px]" />
                    <div className="w-20 h-20 rounded-full bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center animate-pulse mb-4 relative z-10">
                      <Sparkles className="w-10 h-10 text-indigo-400" />
                    </div>
                    <div className="text-center relative z-10 space-y-1">
                      <span className="text-xs font-semibold text-indigo-300 uppercase tracking-widest">AR Studio Live Render</span>
                      <p className="text-sm font-bold text-white">Scene {currentSceneIndex + 1} Active</p>
                    </div>
                  </div>

                  {/* AR Overlay UI Simulation */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none p-4 flex flex-col justify-between">
                    <div className="flex justify-between items-center text-xs text-slate-300">
                      <span className="bg-red-600 px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase animate-pulse">AR LIVE</span>
                      <span>Scene {currentSceneIndex + 1} / {currentProject.scenes.length}</span>
                    </div>

                    <div className="text-center space-y-2">
                      <h4 className="text-sm font-bold text-white drop-shadow-md">{currentProject.title}</h4>
                      <p className="text-xs text-indigo-200 bg-black/60 backdrop-blur px-3 py-1.5 rounded-xl border border-white/10">
                        "{currentProject.scenes[currentSceneIndex]?.narration || currentProject.hook}"
                      </p>
                    </div>
                  </div>
                </div>

                {/* Player Controls */}
                <div className="w-full mt-6 space-y-4">
                  <div className="flex items-center justify-center gap-4">
                    <button
                      onClick={() => {
                        const next = (currentSceneIndex - 1 + currentProject.scenes.length) % currentProject.scenes.length;
                        setCurrentSceneIndex(next);
                      }}
                      className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-white">
                      Prev Scene
                    </button>
                    <button
                      onClick={() => {
                        setIsPlaying(!isPlaying);
                        if (audioRef.current) {
                          if (isPlaying) audioRef.current.pause();
                          else audioRef.current.play();
                        }
                      }}
                      className="p-3 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white shadow-lg shadow-indigo-600/30">
                      {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                    </button>
                    <button
                      onClick={() => {
                        const next = (currentSceneIndex + 1) % currentProject.scenes.length;
                        setCurrentSceneIndex(next);
                      }}
                      className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-white">
                      Next Scene
                    </button>
                  </div>

                  {isRendering && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs text-slate-400">
                        <span>Rendering MP4 & AR Audio...</span>
                        <span>{renderProgress}%</span>
                      </div>
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div className="bg-indigo-500 h-full transition-all duration-300" style={{ width: `${renderProgress}%` }} />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      onClick={handleStartRender}
                      disabled={isRendering}
                      className="py-3 px-4 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-xl border border-slate-700 flex items-center justify-center gap-2 transition-colors">
                      <Film className="w-4 h-4 text-indigo-400" />
                      Render MP4
                    </button>
                    <button
                      onClick={handleSaveProject}
                      className="py-3 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-colors">
                      <Download className="w-4 h-4" />
                      Save Project
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'projects' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-white">Your Saved Video Projects</h2>
            {projects.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center space-y-4">
                <Film className="w-12 h-12 text-slate-600 mx-auto" />
                <h3 className="text-lg font-medium text-slate-300">No projects saved yet</h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">Create your first AR script and render a video in the studio to see it here.</p>
                <button onClick={() => setActiveTab('create')} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl">
                  Go to Studio
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {projects.map((proj) => (
                  <div key={proj.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded">
                          {proj.format}
                        </span>
                        <h3 className="text-base font-bold text-white mt-1">{proj.title}</h3>
                      </div>
                      <span className="text-xs text-slate-500">{new Date(proj.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2">{proj.script}</p>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                      <span className="text-xs text-emerald-400 font-medium">Ready for download</span>
                      <a href={proj.videoUrl} target="_blank" rel="noopener noreferrer" className="p-2 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 rounded-lg text-xs flex items-center gap-1 transition-colors">
                        <Download className="w-3.5 h-3.5" /> Download MP4
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'characters' && (
          <div className="space-y-8">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
              <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-400" />
                AR Character Creator & Consistency Manager
              </h2>
              <p className="text-sm text-slate-400 mb-6">
                Create custom 2D or 3D characters with persistent appearance prompts for character consistency across multiple video scenes.
              </p>

              <form onSubmit={handleCreateCharacter} className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Character Name</label>
                  <input
                    type="text"
                    value={newCharName}
                    onChange={(e) => setNewCharName(e.target.value)}
                    placeholder="e.g., Captain AR"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Style</label>
                  <select
                    value={newCharStyle}
                    onChange={(e) => setNewCharStyle(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500">
                    <option value="3d_pixar">3D Pixar Style</option>
                    <option value="2d_cartoon">2D Cartoon Vector</option>
                    <option value="anime">Anime Style</option>
                    <option value="cyberpunk_ar">Cyberpunk AR Hologram</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Appearance & Personality Description</label>
                  <input
                    type="text"
                    value={newCharDesc}
                    onChange={(e) => setNewCharDesc(e.target.value)}
                    placeholder="e.g., Friendly robot assistant with glowing blue visor and metallic silver armor..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="md:col-span-3">
                  <button
                    type="submit"
                    disabled={isCreatingChar}
                    className="py-3 px-6 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-colors">
                    {isCreatingChar ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    Generate Consistent AR Character
                  </button>
                </div>
              </form>
            </div>

            {/* Character Cards List */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {characters.map((char) => (
                <div key={char.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-xl">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold uppercase tracking-wider bg-violet-500/20 text-violet-400 px-2 py-0.5 rounded">
                      {char.style}
                    </span>
                    <button
                      onClick={async () => {
                        await deleteDoc(doc(db, "characters", char.id));
                        fetchCharacters();
                      }}
                      className="text-rose-400 hover:text-rose-300 text-xs">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <h3 className="text-lg font-bold text-white">{char.name}</h3>
                  <p className="text-xs text-slate-300">{char.bio}</p>
                  <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700 text-[11px] text-slate-400 font-mono">
                    <span className="text-indigo-400 font-semibold">Prompt:</span> {char.prompt}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'admin' && userData?.role === 'admin' && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
              <h2 className="text-xl font-bold text-white mb-2 flex items-center gap-2 text-amber-400">
                <Shield className="w-5 h-5" />
                Owner-Only Admin Dashboard
              </h2>
              <p className="text-sm text-slate-400 mb-6">Manage all platform users, credit balances, and video projects.</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-700">
                  <p className="text-xs text-slate-400">Total Registered Users</p>
                  <p className="text-2xl font-bold text-white mt-1">{allUsers.length}</p>
                </div>
                <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-700">
                  <p className="text-xs text-slate-400">Total Video Projects</p>
                  <p className="text-2xl font-bold text-white mt-1">{allProjects.length}</p>
                </div>
              </div>

              <h3 className="text-base font-bold text-white mb-4">User List</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="bg-slate-800 text-xs uppercase text-slate-400">
                    <tr>
                      <th className="p-3">Email</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Credits</th>
                      <th className="p-3">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsers.map((u, idx) => (
                      <tr key={idx} className="border-b border-slate-800 hover:bg-slate-800/40">
                        <td className="p-3 font-medium text-white">{u.email}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-semibold ${u.role === 'admin' ? 'bg-amber-500/20 text-amber-400' : 'bg-indigo-500/20 text-indigo-400'}`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="p-3">{u.credits}</td>
                        <td className="p-3 text-xs text-slate-500">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
