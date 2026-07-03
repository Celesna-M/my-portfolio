import React, { useState, useMemo, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, deleteDoc, onSnapshot, collection } from 'firebase/firestore';
import { 
  User, Briefcase, PlusCircle, Edit3, X, ExternalLink, Sparkles,
  Save, BookOpen, LayoutList, ChevronRight, Info, Phone, Mail, 
  MessageSquare, Settings, Trash2, Database, Lock, LogOut
} from 'lucide-react';

// ==========================================
// 🔴 1. นำ Config ของ Firebase ของคุณมาใส่ตรงนี้ 🔴
// ==========================================
const firebaseConfig = {
  apiKey: "AIzaSyBS3bqxDdUvt_lUNgMfLefMhdId3THiOx0",
  authDomain: "myportfolio-d0f32.firebaseapp.com",
  projectId: "myportfolio-d0f32",
  storageBucket: "myportfolio-d0f32.firebasestorage.app",
  messagingSenderId: "89462220909",
  appId: "1:89462220909:web:52396e735bdb658a01b764",
  measurementId: "G-Q220QWPY49"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// เราใช้ collection ชื่อ 'portfolio_data' เป็นศูนย์กลาง
const DB_COLLECTION = 'portfolio_data'; 
const myAppId = typeof __app_id !== 'undefined' ? __app_id : 'my_unique_portfolio';

const initialProfile = {
  name: 'สมชาย นักสร้างสรรค์',
  bio: 'นักออกแบบและนักพัฒนาที่รักในการสร้างสรรค์สิ่งใหม่ๆ...',
  email: 'somchai@example.com',
  phone: '0812345678',
  skills: 'React, UI/UX'
};

const themeMap = {
  indigo: { name: 'Indigo', text: 'text-indigo-600', textLight: 'text-indigo-500', bg: 'bg-indigo-600', bgLight: 'bg-indigo-50', border: 'border-indigo-500', gradient: 'from-indigo-500 to-purple-600' },
  emerald: { name: 'Emerald', text: 'text-emerald-600', textLight: 'text-emerald-500', bg: 'bg-emerald-600', bgLight: 'bg-emerald-50', border: 'border-emerald-500', gradient: 'from-emerald-500 to-teal-600' },
  rose: { name: 'Rose', text: 'text-rose-600', textLight: 'text-rose-500', bg: 'bg-rose-600', bgLight: 'bg-rose-50', border: 'border-rose-500', gradient: 'from-rose-500 to-orange-500' },
  slate: { name: 'Professional', text: 'text-slate-800', textLight: 'text-slate-600', bg: 'bg-slate-800', bgLight: 'bg-slate-100', border: 'border-slate-800', gradient: 'from-slate-700 to-slate-900' }
};

export default function App() {
  const [activeTab, setActiveTab] = useState('portfolio');
  
  // Auth State
  const [isAdmin, setIsAdmin] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  
  // Data States
  const [profile, setProfile] = useState(initialProfile);
  const [works, setWorks] = useState([]);
  const [systemConfig, setSystemConfig] = useState({ themeColor: 'slate' });
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  
  // UI States
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [viewingWork, setViewingWork] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const theme = themeMap[systemConfig.themeColor] || themeMap.slate;

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  useEffect(() => {
    // 1. ตรวจสอบสถานะล็อคอิน
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setIsAdmin(!!user);
      setIsCheckingAuth(false);
    });

    // 2. ดึงข้อมูลส่วนกลาง (ทุกคนเห็นเหมือนกัน ไม่ว่าจะล็อคอินหรือไม่)
    const profileRef = doc(db, DB_COLLECTION, myAppId, 'public', 'profile');
    const unsubProfile = onSnapshot(profileRef, (docSnap) => {
      if (docSnap.exists()) setProfile(docSnap.data());
    }, (err) => console.log("รอการเชื่อมต่อฐานข้อมูล..."));

    const sysRef = doc(db, DB_COLLECTION, myAppId, 'public', 'system');
    const unsubSys = onSnapshot(sysRef, (docSnap) => {
      if (docSnap.exists()) setSystemConfig(docSnap.data());
    }, (err) => console.log("รอการเชื่อมต่อฐานข้อมูล..."));

    const worksRef = collection(db, DB_COLLECTION, myAppId, 'works');
    const unsubWorks = onSnapshot(worksRef, (snapshot) => {
      const worksData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      worksData.sort((a, b) => b.createdAt - a.createdAt);
      setWorks(worksData);
      setIsDataLoaded(true);
    }, (err) => {
      console.log("รอการเชื่อมต่อฐานข้อมูล...");
      setIsDataLoaded(true); // อนุญาตให้โหลดหน้าเว็บแม้ข้อมูลจะว่าง
    });

    return () => {
      unsubscribeAuth();
      unsubProfile();
      unsubSys();
      unsubWorks();
    };
  }, []);

  // ฟังก์ชันเฉพาะแอดมิน
  const handleSaveProfile = async (updatedData) => {
    if (!isAdmin) return;
    try {
      await setDoc(doc(db, DB_COLLECTION, myAppId, 'public', 'profile'), updatedData);
      setIsEditingProfile(false);
      showToast('อัปเดตข้อมูลส่วนตัวบน Cloud สำเร็จ!');
    } catch (err) {
      showToast('เกิดข้อผิดพลาด คุณอาจไม่มีสิทธิ์');
    }
  };

  const handleAddWork = async (newWork) => {
    if (!isAdmin) return;
    try {
      const workId = Date.now().toString();
      await setDoc(doc(db, DB_COLLECTION, myAppId, 'works', workId), { ...newWork, createdAt: Date.now() });
      showToast('เพิ่มผลงานสำเร็จ!');
      setActiveTab('portfolio');
    } catch (err) {
      showToast('เกิดข้อผิดพลาด คุณอาจไม่มีสิทธิ์');
    }
  };

  const handleDeleteWork = async (workId) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, DB_COLLECTION, myAppId, 'works', workId));
      showToast('ลบผลงานสำเร็จ!');
      setViewingWork(null);
    } catch (err) {
      showToast('เกิดข้อผิดพลาด');
    }
  };

  const handleSaveSystemConfig = async (newConfig) => {
    if (!isAdmin) return;
    try {
      await setDoc(doc(db, DB_COLLECTION, myAppId, 'public', 'system'), newConfig);
      showToast('บันทึกการตั้งค่าระบบสำเร็จ!');
    } catch (err) {
      showToast('เกิดข้อผิดพลาด');
    }
  };

  if (isCheckingAuth || !isDataLoaded) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50">
        <div className={`w-12 h-12 border-4 ${theme.border} border-t-transparent rounded-full animate-spin mb-4`}></div>
        <p className="text-slate-500 font-medium">Loading Portfolio...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans pb-20 md:pb-0 md:pl-64 relative">
      
      {/* Sidebar Navigation */}
      <nav className="fixed bottom-0 w-full bg-white border-t border-slate-200 flex justify-around p-2 z-40 md:w-64 md:h-screen md:flex-col md:justify-start md:border-t-0 md:border-r md:left-0 md:top-0 md:p-3 overflow-x-auto shadow-sm">
        <div className="hidden md:block p-6 mb-2">
          <h1 className={`text-xl font-bold ${theme.text}`}>{profile.name.split(' ')[0]}'s Portfolio</h1>
          {isAdmin && (
            <span className="inline-flex items-center mt-2 px-2 py-1 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full">
              <Database className="w-3 h-3 mr-1" /> ADMIN MODE
            </span>
          )}
        </div>
        
        {/* เมนูที่ทุกคนเห็น */}
        <NavButton tab="portfolio" icon={BookOpen} label="ผลงาน" activeTab={activeTab} setActive={setActiveTab} theme={theme} />
        <NavButton tab="contact" icon={Phone} label="ติดต่อ" activeTab={activeTab} setActive={setActiveTab} theme={theme} />
        
        {/* เมนูที่เห็นเฉพาะตอนล็อคอิน (Admin) */}
        {isAdmin && (
          <>
            <div className="hidden md:block my-4 border-t border-slate-100 w-full"></div>
            <NavButton tab="add" icon={PlusCircle} label="ลงงานใหม่" activeTab={activeTab} setActive={setActiveTab} theme={theme} />
            <NavButton tab="profile" icon={User} label="แก้ไขโปรไฟล์" activeTab={activeTab} setActive={setActiveTab} theme={theme} />
            <NavButton tab="settings" icon={Settings} label="ตั้งค่าระบบ" activeTab={activeTab} setActive={setActiveTab} theme={theme} />
          </>
        )}

        {/* ปุ่มล็อคอิน (ซ่อนรูปกุญแจไว้มุมล่าง) */}
        <div className="md:mt-auto">
          {isAdmin ? (
            <button 
              onClick={() => { signOut(auth); setActiveTab('portfolio'); }}
              className="flex flex-col md:flex-row items-center min-w-[72px] md:w-full md:px-6 md:py-4 p-2 rounded-xl text-red-500 hover:bg-red-50 font-medium transition-all"
            >
              <LogOut className="w-5 h-5 md:w-6 md:h-6 md:mr-3" />
              <span className="text-[10px] md:text-sm mt-1 md:mt-0 whitespace-nowrap">ออกจากระบบ</span>
            </button>
          ) : (
            <button 
              onClick={() => setShowLogin(true)}
              className="flex flex-col md:flex-row items-center md:px-6 md:py-4 p-2 rounded-xl text-slate-300 hover:text-slate-500 transition-all opacity-50 hover:opacity-100"
              title="Admin Login"
            >
              <Lock className="w-4 h-4" />
            </button>
          )}
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="p-4 md:p-8 max-w-4xl mx-auto min-h-screen relative">
        
        {toastMessage && (
          <div className="fixed top-4 left-1/2 transform -translate-x-1/2 bg-slate-800 text-white px-4 py-2 rounded-full shadow-lg z-50 text-sm animate-fade-in-down flex items-center">
            <Sparkles className="w-4 h-4 mr-2" />
            {toastMessage}
          </div>
        )}

        {/* Tab Routing */}
        {activeTab === 'portfolio' && !viewingWork && (
          <PortfolioView works={works} onViewWork={setViewingWork} profile={profile} theme={theme} />
        )}

        {activeTab === 'contact' && !viewingWork && (
          <ContactView profile={profile} theme={theme} />
        )}

        {/* Admin Views */}
        {isAdmin && activeTab === 'add' && !viewingWork && (
          <AddWorkForm onAdd={handleAddWork} theme={theme} />
        )}

        {isAdmin && activeTab === 'profile' && !viewingWork && (
          <ProfileView profile={profile} isEditing={isEditingProfile} setIsEditing={setIsEditingProfile} onSave={handleSaveProfile} theme={theme} />
        )}

        {isAdmin && activeTab === 'settings' && !viewingWork && (
          <SystemSettingsView config={systemConfig} onSave={handleSaveSystemConfig} theme={theme} />
        )}

        {/* Work Detail Modal */}
        {viewingWork && (
          <WorkDetailView work={viewingWork} onClose={() => setViewingWork(null)} onDelete={handleDeleteWork} theme={theme} isAdmin={isAdmin} />
        )}

      </main>

      {/* Admin Login Modal */}
      {showLogin && !isAdmin && (
        <LoginModal onClose={() => setShowLogin(false)} theme={theme} auth={auth} showToast={showToast} />
      )}
    </div>
  );
}

// ==========================================
// Sub-Components
// ==========================================

function LoginModal({ onClose, theme, auth, showToast }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      showToast('เข้าสู่ระบบสำเร็จ! เปิดโหมดจัดการเว็บ');
      onClose();
    } catch (error) {
      showToast('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-white rounded-2xl p-6 md:p-8 w-full max-w-sm shadow-xl relative">
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"><X className="w-5 h-5"/></button>
        <div className={`w-12 h-12 ${theme.bgLight} ${theme.text} rounded-full flex items-center justify-center mb-4 mx-auto`}>
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-xl font-bold text-center text-slate-800 mb-2">เข้าสู่ระบบสำหรับเจ้าของ</h3>
        <p className="text-sm text-center text-slate-500 mb-6">ผู้เข้าชมทั่วไปไม่ต้องเข้าสู่ระบบ</p>
        
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">อีเมลแอดมิน</label>
            <input type="email" required className={`w-full border rounded-lg px-4 py-2 focus:ring-2 focus:${theme.border} outline-none`} value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">รหัสผ่าน</label>
            <input type="password" required className={`w-full border rounded-lg px-4 py-2 focus:ring-2 focus:${theme.border} outline-none`} value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <button type="submit" disabled={loading} className={`w-full ${theme.bg} text-white font-medium py-2.5 rounded-xl hover:opacity-90 transition shadow-sm`}>
            {loading ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>
      </div>
    </div>
  );
}

function NavButton({ tab, icon: Icon, label, activeTab, setActive, theme }) {
  const isActive = activeTab === tab;
  return (
    <button 
      onClick={() => setActive(tab)}
      className={`flex flex-col md:flex-row items-center min-w-[72px] md:w-full md:px-6 md:py-4 p-2 rounded-xl transition-all ${
        isActive ? `${theme.text} ${theme.bgLight} font-semibold` : 'text-slate-500 hover:bg-slate-100 font-medium'
      }`}
    >
      <Icon className={`w-5 h-5 md:w-6 md:h-6 md:mr-3 ${isActive ? 'scale-110 transition-transform' : ''}`} />
      <span className="text-[10px] md:text-base mt-1 md:mt-0 whitespace-nowrap">{label}</span>
    </button>
  );
}

function PortfolioView({ works, onViewWork, profile, theme }) {
  const categories = useMemo(() => {
    const cats = {};
    works.forEach(work => {
      const cat = work.category || 'อื่นๆ';
      if (!cats[cat]) cats[cat] = [];
      cats[cat].push(work);
    });
    return cats;
  }, [works]);

  return (
    <div className="space-y-8 animate-fade-in">
      <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row items-center gap-6">
        <div className={`w-20 h-20 md:w-24 md:h-24 bg-gradient-to-tr ${theme.gradient} rounded-full flex-shrink-0 flex items-center justify-center text-white shadow-md`}>
          <Briefcase className="w-10 h-10" />
        </div>
        <div className="text-center md:text-left">
          <h2 className="text-2xl font-bold text-slate-800 mb-2">สารบัญผลงาน</h2>
          <p className="text-slate-600">
            ยินดีต้อนรับสู่พื้นที่รวบรวมผลงานของ <strong>{profile.name}</strong> 
            เลือกดูผลงานตามหมวดหมู่ด้านล่างนี้ได้เลยครับ
          </p>
        </div>
      </section>

      <div className="space-y-6">
        {Object.keys(categories).length === 0 ? (
          <div className="text-center text-slate-400 py-10 bg-white rounded-2xl border border-dashed border-slate-300">
            ยังไม่มีผลงานในระบบ
          </div>
        ) : (
          Object.entries(categories).map(([category, items]) => (
            <div key={category} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="bg-slate-50 border-b border-slate-100 px-6 py-4 flex items-center">
                <LayoutList className={`w-5 h-5 ${theme.text} mr-2`} />
                <h3 className="text-lg font-semibold text-slate-800">{category}</h3>
                <span className={`ml-auto ${theme.bgLight} ${theme.text} text-xs font-bold px-2 py-1 rounded-full`}>
                  {items.length} ผลงาน
                </span>
              </div>
              
              <ul className="divide-y divide-slate-100">
                {items.map(work => (
                  <li key={work.id}>
                    <button 
                      onClick={() => onViewWork(work)}
                      className="w-full text-left px-6 py-4 hover:bg-slate-50 transition-colors flex items-center justify-between group"
                    >
                      <div className="pr-4">
                        <h4 className={`font-medium text-slate-800 group-hover:${theme.text} transition-colors`}>{work.title}</h4>
                        <p className="text-sm text-slate-500 mt-1 line-clamp-1">{work.summary}</p>
                      </div>
                      <ChevronRight className={`w-5 h-5 text-slate-300 group-hover:${theme.text} flex-shrink-0`} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function WorkDetailView({ work, onClose, onDelete, theme, isAdmin }) {
  const [viewMode, setViewMode] = useState('summary'); 
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden animate-fade-in relative">
      <div className={`relative h-32 bg-gradient-to-r ${theme.gradient} flex items-end p-6`}>
        <button onClick={onClose} className="absolute top-4 right-4 bg-white/20 hover:bg-white/30 text-white p-2 rounded-full backdrop-blur-sm transition">
          <X className="w-5 h-5" />
        </button>
        <div className="text-white w-full pr-10">
          <span className="bg-white/20 text-xs px-2 py-1 rounded backdrop-blur-sm font-medium tracking-wide uppercase mb-2 inline-block">
            {work.category}
          </span>
          <h2 className="text-2xl font-bold shadow-sm truncate">{work.title}</h2>
        </div>
      </div>

      <div className="p-6 md:p-8">
        
        <div className="flex bg-slate-100 p-1 rounded-lg mb-6 w-full max-w-sm mx-auto">
          <button onClick={() => setViewMode('summary')} className={`flex-1 flex items-center justify-center py-2 text-sm font-medium rounded-md transition-all ${viewMode === 'summary' ? `bg-white ${theme.text} shadow-sm` : 'text-slate-500'}`}>
            <Sparkles className="w-4 h-4 mr-2" /> สรุปย่อ
          </button>
          <button onClick={() => setViewMode('full')} className={`flex-1 flex items-center justify-center py-2 text-sm font-medium rounded-md transition-all ${viewMode === 'full' ? `bg-white ${theme.text} shadow-sm` : 'text-slate-500'}`}>
            <BookOpen className="w-4 h-4 mr-2" /> รายละเอียด
          </button>
        </div>

        <div className="min-h-[150px]">
          {viewMode === 'summary' ? (
            <div className={`${theme.bgLight} border border-white/50 p-5 rounded-xl text-slate-800`}>
              <h3 className={`font-semibold mb-2 flex items-center ${theme.text}`}>
                <Info className="w-5 h-5 mr-2" /> ใจความสำคัญ
              </h3>
              <p className="leading-relaxed">{work.summary}</p>
            </div>
          ) : (
            <div className="text-slate-700 leading-relaxed space-y-4">
              <p className="whitespace-pre-line">{work.description}</p>
            </div>
          )}
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
          {work.link ? (
            <a href={work.link} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center px-6 py-3 ${theme.bg} text-white font-medium rounded-xl hover:opacity-90 transition-opacity w-full md:w-auto justify-center`}>
              ดูผลงานจริง <ExternalLink className="w-4 h-4 ml-2" />
            </a>
          ) : <div></div>}

          {/* ลบผลงานได้เฉพาะตอนล็อคอินเป็น Admin */}
          {isAdmin && (
            showConfirmDelete ? (
              <div className="flex items-center bg-red-50 p-2 rounded-lg w-full md:w-auto">
                <span className="text-sm text-red-600 mr-3 px-2">ยืนยันการลบ?</span>
                <button onClick={() => setShowConfirmDelete(false)} className="px-3 py-1 text-sm bg-white border border-red-200 text-slate-600 rounded mr-2">ยกเลิก</button>
                <button onClick={() => onDelete(work.id)} className="px-3 py-1 text-sm bg-red-600 text-white rounded">ลบเลย</button>
              </div>
            ) : (
              <button onClick={() => setShowConfirmDelete(true)} className="text-red-500 hover:text-red-700 flex items-center text-sm font-medium p-2">
                <Trash2 className="w-4 h-4 mr-1" /> ลบผลงาน
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
}

function ContactView({ profile, theme }) {
  return (
    <div className="animate-fade-in max-w-2xl mx-auto mt-4">
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100 text-center">
        <div className={`w-20 h-20 ${theme.bgLight} ${theme.text} rounded-full flex items-center justify-center mx-auto mb-6`}>
          <MessageSquare className="w-10 h-10" />
        </div>
        <h2 className="text-3xl font-bold text-slate-800 mb-4">ช่องทางการติดต่อ</h2>
        <p className="text-slate-500 mb-8 max-w-md mx-auto">
          สนใจร่วมงาน หรือมีข้อสงสัยเกี่ยวกับผลงาน สามารถติดต่อ {profile.name} ได้โดยตรงผ่านช่องทางด้านล่างนี้
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <a href={`mailto:${profile.email}`} className={`group flex flex-col items-center p-6 border-2 border-slate-100 hover:${theme.border} rounded-2xl transition-all hover:shadow-md bg-slate-50 hover:bg-white`}>
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm mb-4 group-hover:scale-110 transition-transform">
              <Mail className={`w-6 h-6 ${theme.textLight}`} />
            </div>
            <h3 className="font-semibold text-slate-800 mb-1">อีเมล</h3>
            <p className={`text-sm text-slate-500 group-hover:${theme.text}`}>{profile.email}</p>
          </a>
          <a href={`tel:${profile.phone}`} className={`group flex flex-col items-center p-6 border-2 border-slate-100 hover:${theme.border} rounded-2xl transition-all hover:shadow-md bg-slate-50 hover:bg-white`}>
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm mb-4 group-hover:scale-110 transition-transform">
              <Phone className={`w-6 h-6 ${theme.textLight}`} />
            </div>
            <h3 className="font-semibold text-slate-800 mb-1">โทรศัพท์</h3>
            <p className={`text-sm text-slate-500 group-hover:${theme.text}`}>{profile.phone || 'ยังไม่ได้ระบุ'}</p>
          </a>
        </div>
      </div>
    </div>
  );
}

// ----------------------------------------------------
// โซนแบบฟอร์ม Admin (จะแสดงผลเฉพาะเมื่อล็อคอินแล้วเท่านั้น)
// ----------------------------------------------------

function AddWorkForm({ onAdd, theme }) {
  const [formData, setFormData] = useState({ title: '', category: 'Web Development', summary: '', description: '', link: '' });

  const handleAutoSummarize = () => {
    if (!formData.description) return;
    setFormData(prev => ({...prev, summary: `[สรุปอัตโนมัติ]: เน้นความสำคัญของ ${formData.title} ถูกออกแบบมาเพื่อ...`}));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title) return;
    onAdd(formData);
    setFormData({ title: '', category: 'Web Development', summary: '', description: '', link: '' });
  };

  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-100 animate-fade-in">
      <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center">
        <PlusCircle className={`w-6 h-6 mr-2 ${theme.text}`} /> เพิ่มผลงานลงฐานข้อมูล
      </h2>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">ชื่อผลงาน</label>
          <input type="text" required className={`w-full border rounded-lg px-4 py-2 focus:ring-2 focus:${theme.border} outline-none`} value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">หมวดหมู่</label>
          <select className={`w-full border rounded-lg px-4 py-2 focus:ring-2 focus:${theme.border} outline-none`} value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
            <option>Web Development</option><option>Graphic Design</option><option>Marketing</option><option>Others</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">รายละเอียดเต็ม</label>
          <textarea required rows="4" className={`w-full border rounded-lg px-4 py-2 focus:ring-2 focus:${theme.border} outline-none`} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
        </div>
        <div className={`${theme.bgLight} border ${theme.border} border-opacity-30 p-4 rounded-xl`}>
          <div className="flex justify-between items-center mb-2">
            <label className={`block text-sm font-semibold ${theme.text}`}>สรุปใจความสำคัญ</label>
            <button type="button" onClick={handleAutoSummarize} className={`text-xs ${theme.bg} text-white px-3 py-1.5 rounded-full flex items-center hover:opacity-90 transition`}><Sparkles className="w-3 h-3 mr-1" /> ช่วยย่อ</button>
          </div>
          <textarea required rows="2" className={`w-full border rounded-lg px-4 py-2 focus:ring-2 outline-none bg-white`} value={formData.summary} onChange={e => setFormData({...formData, summary: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">ลิงก์ผลงาน (ถ้ามี)</label>
          <input type="url" className={`w-full border rounded-lg px-4 py-2 focus:ring-2 focus:${theme.border} outline-none`} value={formData.link} onChange={e => setFormData({...formData, link: e.target.value})} />
        </div>
        <button type="submit" className={`w-full bg-slate-900 text-white font-medium py-3 rounded-xl hover:bg-slate-800 flex justify-center items-center`}>
          <Save className="w-5 h-5 mr-2" /> บันทึกและเผยแพร่
        </button>
      </form>
    </div>
  );
}

function ProfileView({ profile, isEditing, setIsEditing, onSave, theme }) {
  const [formData, setFormData] = useState(profile);
  useEffect(() => setFormData(profile), [profile, isEditing]);

  if (!isEditing) {
    return (
      <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-slate-100 relative animate-fade-in">
        <button onClick={() => setIsEditing(true)} className={`absolute top-6 right-6 ${theme.text} ${theme.bgLight} p-2 rounded-full hover:brightness-95`}><Edit3 className="w-5 h-5" /></button>
        <div className="flex flex-col items-center mb-6 text-center">
          <div className={`w-24 h-24 bg-gradient-to-tr ${theme.gradient} rounded-full flex items-center justify-center mb-4 text-white`}><User className="w-10 h-10" /></div>
          <h2 className="text-2xl font-bold text-slate-800">{profile.name}</h2>
          <p className="text-slate-500">{profile.email}</p>
        </div>
        <div className="space-y-4">
          <div><h3 className="text-sm font-semibold text-slate-400 uppercase mb-1">เกี่ยวกับฉัน</h3><p className="bg-slate-50 p-4 rounded-xl">{profile.bio}</p></div>
          <div><h3 className="text-sm font-semibold text-slate-400 uppercase mb-1">ทักษะ</h3>
            <div className="flex gap-2 mt-2">{profile.skills?.split(',').map((s, i) => <span key={i} className="bg-white border px-3 py-1 text-sm rounded-full">{s.trim()}</span>)}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border animate-fade-in">
      <div className="flex justify-between items-center mb-6"><h2 className="text-2xl font-bold">แก้ไขโปรไฟล์</h2><button onClick={() => setIsEditing(false)}><X className="w-6 h-6 text-slate-400"/></button></div>
      <form onSubmit={(e) => { e.preventDefault(); onSave(formData); }} className="space-y-4">
        <input type="text" placeholder="ชื่อ-สกุล" required className="w-full border rounded-lg px-4 py-2" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
        <div className="grid grid-cols-2 gap-4">
          <input type="email" placeholder="อีเมล" required className="w-full border rounded-lg px-4 py-2" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
          <input type="tel" placeholder="เบอร์โทร" className="w-full border rounded-lg px-4 py-2" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
        </div>
        <textarea placeholder="เกี่ยวกับฉัน" rows="3" required className="w-full border rounded-lg px-4 py-2" value={formData.bio} onChange={e => setFormData({...formData, bio: e.target.value})} />
        <input type="text" placeholder="ทักษะ (คั่นด้วยลูกน้ำ)" required className="w-full border rounded-lg px-4 py-2" value={formData.skills} onChange={e => setFormData({...formData, skills: e.target.value})} />
        <div className="flex gap-3 pt-4">
          <button type="button" onClick={() => setIsEditing(false)} className="flex-1 bg-slate-100 py-2.5 rounded-xl">ยกเลิก</button>
          <button type="submit" className={`flex-1 ${theme.bg} text-white py-2.5 rounded-xl flex justify-center items-center`}><Save className="w-4 h-4 mr-2"/> บันทึกข้อมูล</button>
        </div>
      </form>
    </div>
  );
}

function SystemSettingsView({ config, onSave, theme }) {
  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border animate-fade-in">
      <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center"><Settings className="mr-2"/> ตั้งค่าระบบเว็บไซต์</h2>
      <div className="space-y-6">
        <div>
          <h3 className="font-semibold mb-3">เลือกธีมสีเว็บไซต์</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Object.keys(themeMap).map(key => (
              <button key={key} onClick={() => onSave({...config, themeColor: key})} className={`p-4 border-2 rounded-xl text-center ${config.themeColor === key ? themeMap[key].border : 'border-slate-100'}`}>
                <div className={`w-6 h-6 rounded-full ${themeMap[key].bg} mx-auto mb-2`}></div>
                <span className="text-sm font-medium">{themeMap[key].name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}