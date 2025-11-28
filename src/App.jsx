import React, { useState, useEffect } from 'react';
import { Star, Settings, RotateCcw, Trophy, CheckCircle, XCircle, Brain, User, Download, Table, Sparkles, TrendingUp, Trash2, AlertTriangle, Lock, Plus, Calendar, ArrowRight, ArrowDown, School, Castle, Eraser, ChevronDown } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, addDoc, getDocs, serverTimestamp, writeBatch } from 'firebase/firestore';

// ▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼▼
// Firebase 設定
// ▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲▲
const firebaseConfig = {
  apiKey: "AIzaSyCNmqtzcE444Z6wMNYt9VG967NbA12atoQ",
  authDomain: "chuntok-math-multiplication.firebaseapp.com",
  projectId: "chuntok-math-multiplication",
  storageBucket: "chuntok-math-multiplication.firebasestorage.app",
  messagingSenderId: "305046051528",
  appId: "1:305046051528:web:80a33abd04f41b811863fd",
  measurementId: "G-KQRB5MGJWY"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = 'chuntok-math-app-addition'; // ★ 加法專用 ID

const GRADES = [1, 2, 3, 4, 5, 6];
const CLASSES = ['信', '望', '愛'];
const STUDENT_NUMBERS = Array.from({ length: 30 }, (_, i) => i + 1);
const ADMIN_PASSWORD = "23517244"; 

const GROWTH_QUOTES = [
  "加法是數學的基石，一步步往上疊！", 
  "每一次進位，都是你思維的升級！", 
  "把數字加起來，就像收集城堡的磚塊！", 
  "不要怕數字變大，那代表你的能力在長大！", 
  "專注當下，每一題都是通往城堡的新階梯！", 
  "相信自己，你的潛力是無限加法！", 
  "慢慢來，算對比算快更重要，城堡是一磚一瓦蓋起來的！", 
  "今天的努力 + 昨天的堅持 = 明天的成功！", 
  "遇到困難別放棄，進位後又是新天地！", 
  "你是加法城堡裡最勇敢的騎士！"
];

const FEEDBACK_MESSAGES = {
  perfect: ["加法大師！", "全對！太強了！", "城堡守護者！", "你是真鐸神算！"],
  excellent: ["太棒了！", "表現優異！", "進位很熟練喔！", "非常厲害！"],
  good: ["做得好！", "繼續保持！", "算得很不錯！", "不錯的嘗試！"],
  needsPractice: ["熟能生巧！", "注意進位喔！", "別灰心，加油！", "多練習就會了！"]
};

// --- 加法核心邏輯 ---

const calculateCarryCount = (num1, num2) => {
  let carries = 0;
  let s1 = num1.toString().split('').reverse();
  let s2 = num2.toString().split('').reverse();
  let carry = 0;
  const len = Math.max(s1.length, s2.length);
  for (let i = 0; i < len; i++) {
    let d1 = parseInt(s1[i] || '0');
    let d2 = parseInt(s2[i] || '0');
    let sum = d1 + d2 + carry;
    if (sum >= 10) { carries++; carry = 1; } else { carry = 0; }
  }
  return carries;
};

const generateAdditionQuestion = (digitA, digitB, allowCarry, carryCountReq) => {
  let attempts = 0;
  while (attempts < 500) {
    attempts++;
    const minA = Math.pow(10, digitA - 1);
    const maxA = Math.pow(10, digitA) - 1;
    const minB = Math.pow(10, digitB - 1);
    const maxB = Math.pow(10, digitB) - 1;
    let n1 = Math.floor(Math.random() * (maxA - minA + 1)) + minA;
    let n2 = Math.floor(Math.random() * (maxB - minB + 1)) + minB;
    if (Math.random() > 0.5) [n1, n2] = [n2, n1];
    const actualCarries = calculateCarryCount(n1, n2);
    if (!allowCarry) {
      if (actualCarries === 0) return { num1: n1, num2: n2, ans: n1 + n2 };
    } else {
      if (carryCountReq === 'any') {
        if (actualCarries > 0) return { num1: n1, num2: n2, ans: n1 + n2 };
      } else {
        if (actualCarries === carryCountReq) return { num1: n1, num2: n2, ans: n1 + n2 };
      }
    }
  }
  return { num1: 10, num2: 10, ans: 20 };
};

const getFeedback = (score, total) => {
  const percentage = (score / total) * 100;
  if (percentage === 100) return FEEDBACK_MESSAGES.perfect[Math.floor(Math.random() * FEEDBACK_MESSAGES.perfect.length)];
  if (percentage >= 80) return FEEDBACK_MESSAGES.excellent[Math.floor(Math.random() * FEEDBACK_MESSAGES.excellent.length)];
  if (percentage >= 60) return FEEDBACK_MESSAGES.good[Math.floor(Math.random() * FEEDBACK_MESSAGES.good.length)];
  return FEEDBACK_MESSAGES.needsPractice[Math.floor(Math.random() * FEEDBACK_MESSAGES.needsPractice.length)];
};

const getRandomQuote = () => GROWTH_QUOTES[Math.floor(Math.random() * GROWTH_QUOTES.length)];
const formatTime = (seconds) => {
  if (!seconds) return '--';
  if (seconds < 60) return `${seconds}秒`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}分${s < 10 ? '0' : ''}${s}秒`;
};

const getClassName = (row) => {
  if (row.classVal && row.classVal !== "") return row.classVal;
  if (row.class && row.class !== "") return row.class;
  return '❓'; 
};

const downloadCSV = (data) => {
  const BOM = '\uFEFF';
  const headers = ['年級', '班別', '學號', '模式', '位數組合', '進位設定', '得分', '總題數', '耗時(秒)', '準確率', '日期時間'];
  const csvContent = [headers.join(','), ...data.map(row => {
      let carryStr = '混合';
      if (row.carryConfig) {
         if (!row.carryConfig.allow) carryStr = '不進位';
         else carryStr = row.carryConfig.count === 'any' ? '隨機進位' : `進位${row.carryConfig.count}次`;
      }
      let digitStr = row.digits ? `${row.digits.a}位 + ${row.digits.b}位` : '未記錄';
      return [
        row.grade, getClassName(row), row.number, row.mode === 'mc' ? '選擇題' : '填數字',
        digitStr, carryStr, row.score, row.total, row.duration || '-', 
        `${Math.round((row.score / row.total) * 100)}%`,
        row.timestamp ? new Date(row.timestamp.seconds * 1000).toLocaleString('zh-HK') : '剛剛'
      ].join(',');
    })].join('\n');
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `真鐸學校_加法成績表_${new Date().toLocaleDateString()}.csv`;
  link.click();
};

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('login');
  const [currentQuote, setCurrentQuote] = useState(getRandomQuote());
  
  const [studentInfo, setStudentInfo] = useState({ grade: 1, classVal: '信', number: 1 });
  
  const [digitConfig, setDigitConfig] = useState({ a: 2, b: 1 });
  const [carryConfig, setCarryConfig] = useState({ allow: false, count: 'any' });
  const [gameMode, setGameMode] = useState('mc');
  const [layoutMode, setLayoutMode] = useState('horizontal');
  const [questionCount, setQuestionCount] = useState(10);
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [questions, setQuestions] = useState([]);
  const [userAnswer, setUserAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [startTime, setStartTime] = useState(null);
  const [gameDuration, setGameDuration] = useState(0);
  
  const [reportData, setReportData] = useState([]);
  const [loadingReport, setLoadingReport] = useState(false);
  const [rawGradeData, setRawGradeData] = useState([]); 
  const [leaderboard, setLeaderboard] = useState([]); 
  const [filterClass, setFilterClass] = useState('my_class'); 
  
  const DIGIT_OPTIONS = [
    { a: 1, b: 1, label: "1位 + 1位" },
    { a: 2, b: 1, label: "2位 + 1位" },
    { a: 2, b: 2, label: "2位 + 2位" },
    { a: 3, b: 2, label: "3位 + 2位" },
    { a: 3, b: 3, label: "3位 + 3位" },
    { a: 4, b: 3, label: "4位 + 3位" },
    { a: 5, b: 4, label: "5位 + 4位" },
    { a: 5, b: 5, label: "5位 + 5位" },
  ];

  useEffect(() => {
    signInAnonymously(auth);
    return onAuthStateChanged(auth, setUser);
  }, []);

  useEffect(() => { setCurrentQuote(getRandomQuote()); }, [view]);

  // ★ 自動抓取資料：進入結果頁、老師頁或年級改變時
  useEffect(() => {
    if (user && (view === 'result' || view === 'teacher')) {
        fetchGradeData(studentInfo.grade);
    }
  }, [user, view, studentInfo.grade]);

  const fetchGradeData = async (currentGrade) => {
    if (!user) return;
    try {
      const q = collection(db, 'artifacts', appId, 'public', 'data', 'addition_scores');
      const querySnapshot = await getDocs(q);
      const allScores = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      const gradeScores = allScores.filter(s => s.grade === currentGrade);
      
      if (view === 'teacher') {
          setReportData(allScores.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0)));
      } else {
          setRawGradeData(gradeScores);
      }
    } catch (error) { console.error("無法獲取數據:", error); }
  };

  useEffect(() => {
    if (rawGradeData.length === 0) {
      setLeaderboard([]);
      return;
    }
    
    let filtered = [...rawGradeData];
    
    // 寬鬆篩選：只要位數設定相同即可，進位設定若無則視為通過 (相容舊資料)
    filtered = filtered.filter(item => 
      item.digits && item.digits.a === digitConfig.a && item.digits.b === digitConfig.b &&
      (item.carryConfig ? item.carryConfig.allow === carryConfig.allow : true)
    );

    if (filterClass === 'my_class') {
      filtered = filtered.filter(item => getClassName(item) === studentInfo.classVal);
    } else if (filterClass !== 'all') {
      filtered = filtered.filter(item => getClassName(item) === filterClass);
    }

    // 排序：分數高 > 耗時短 > 時間新
    filtered.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const durationA = a.duration || 99999;
      const durationB = b.duration || 99999;
      if (durationA !== durationB) return durationA - durationB;
      return (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0);
    });

    setLeaderboard(filtered.slice(0, 10)); 
  }, [rawGradeData, filterClass, studentInfo.classVal, digitConfig, carryConfig]);

  const saveResult = async (finalScore, maxC, duration) => {
    if (!user) return;
    const safeClass = studentInfo.classVal || '信';
    try {
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'addition_scores'), { 
        grade: studentInfo.grade,
        class: safeClass,    
        classVal: safeClass, 
        number: studentInfo.number,
        mode: gameMode, 
        digits: digitConfig,
        carryConfig: carryConfig, 
        score: finalScore, 
        total: questionCount, 
        maxCombo: maxC,
        duration: duration,
        timestamp: serverTimestamp(), 
        userId: user.uid
      });
      // 存檔成功後，再次抓取以更新排行榜
      await fetchGradeData(studentInfo.grade);
    } catch (error) { console.error("上傳失敗", error); }
  };

  const fetchReport = async () => {
    if (!user) return;
    setLoadingReport(true);
    try {
      const q = collection(db, 'artifacts', appId, 'public', 'data', 'addition_scores');
      const querySnapshot = await getDocs(q);
      const data = querySnapshot.docs.map(doc => ({ id: doc.id, ref: doc.ref, ...doc.data() }));
      data.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
      setReportData(data);
    } catch (error) { console.error("獲取報表失敗", error); }
    setLoadingReport(false);
  };

  const handleResetData = async () => {
    const confirmReset = window.confirm("【新學年設定】\n\n您即將清除所有舊的「加法」成績紀錄，以迎接新學年！\n此操作無法復原！確定執行？");
    if (!confirmReset) return;
    const password = window.prompt("請輸入管理員密碼以確認執行：");
    if (password !== ADMIN_PASSWORD) { alert("密碼錯誤！"); return; }
    setLoadingReport(true);
    try {
      const batch = writeBatch(db);
      const q = collection(db, 'artifacts', appId, 'public', 'data', 'addition_scores');
      const snapshot = await getDocs(q);
      snapshot.docs.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
      
      setReportData([]);
      setRawGradeData([]);
      alert("✅ 已成功清除所有舊紀錄，新學年開始！");
    } catch (error) { console.error("重置失敗", error); }
    setLoadingReport(false);
  };

  const startGame = () => {
    const newQuestions = [];
    for (let i = 0; i < questionCount; i++) {
      const q = generateAdditionQuestion(digitConfig.a, digitConfig.b, carryConfig.allow, carryConfig.count);
      let options = [];
      if (gameMode === 'mc') {
        const opts = new Set([q.ans]);
        while (opts.size < 4) {
          let fake;
          const r = Math.random();
          if (r < 0.3) fake = q.ans + 10;
          else if (r < 0.6) fake = q.ans - 10;
          else if (r < 0.8) fake = q.ans + (Math.floor(Math.random() * 5) + 1);
          else fake = q.ans - (Math.floor(Math.random() * 5) + 1);
          if (fake > 0 && fake !== q.ans) opts.add(fake);
        }
        options = Array.from(opts).sort(() => Math.random() - 0.5);
      }
      newQuestions.push({ ...q, options });
    }
    setQuestions(newQuestions); setCurrentQuestionIndex(0); setScore(0); setCombo(0); setMaxCombo(0); setFeedback(null); setUserAnswer(''); 
    setStartTime(Date.now());
    setFilterClass('my_class');
    setView('game');
  };

  const handleAnswer = (answerVal) => {
    const currentQ = questions[currentQuestionIndex];
    const isCorrect = parseInt(answerVal) === currentQ.ans;
    let currentScore = score, currentCombo = combo, currentMaxCombo = maxCombo;
    if (isCorrect) {
      currentScore += 1; currentCombo += 1; if (currentCombo > maxCombo) currentMaxCombo = currentCombo;
      setScore(currentScore); setCombo(currentCombo); setMaxCombo(currentMaxCombo); setFeedback('correct');
    } else { currentCombo = 0; setCombo(0); setFeedback('wrong'); }
    
    // ★ 關鍵修復：改為 async/await，確保先存檔，再切換 View
    setTimeout(async () => {
      if (currentQuestionIndex + 1 < questions.length) {
        setCurrentQuestionIndex(prev => prev + 1); setUserAnswer(''); setFeedback(null);
      } else { 
        const endTime = Date.now();
        const durationSeconds = Math.round((endTime - startTime) / 1000);
        setGameDuration(durationSeconds);
        
        // 先切換視圖，提升 UX (感覺不卡頓)，同時後台開始存檔
        await saveResult(currentScore, currentMaxCombo, durationSeconds); 
        setView('result'); 
      }
    }, 2000);
  };

  const handleKeypadInput = (num) => {
    if (feedback) return;
    if (num === 'del') {
        if (gameMode === 'input' && layoutMode === 'vertical') {
             setUserAnswer(prev => prev.slice(1)); 
        } else {
             setUserAnswer(prev => prev.slice(0, -1)); 
        }
    }
    else if (num === 'submit') { if (userAnswer !== '') handleAnswer(userAnswer); }
    else { 
        if (userAnswer.length < 6) {
            if (gameMode === 'input' && layoutMode === 'vertical') {
                setUserAnswer(prev => num.toString() + prev);
            } else {
                setUserAnswer(prev => prev + num);
            }
        } 
    } 
  };

  const GrowthQuote = () => (
    <div className="w-full mt-4 p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 flex items-center gap-3 animate-fade-in">
      <Sparkles className="w-5 h-5 text-indigo-500 flex-shrink-0" />
      <p className="text-sm text-indigo-800 font-medium italic">"{currentQuote}"</p>
    </div>
  );

  const renderLogin = () => (
    <div className="flex flex-col items-center w-full space-y-6 animate-fade-in">
      <header className="text-center space-y-2">
        <div className="inline-flex p-3 bg-white rounded-2xl shadow-md mb-2">
          <School className="w-10 h-10 text-indigo-600" />
        </div>
        <h1 className="text-3xl font-black text-slate-800 tracking-tight">真鐸學校</h1>
        <div className="flex flex-col items-center justify-center gap-1">
          <span className="text-sm font-bold text-slate-500 tracking-wider">數學樂園</span>
          <div className="flex items-center gap-2">
            <Castle className="w-6 h-6 text-rose-500" />
            <h2 className="text-2xl font-black text-slate-700">加法城堡</h2>
          </div>
        </div>
      </header>

      <div className="bg-white p-6 md:p-8 rounded-3xl shadow-xl w-full border border-white/50 space-y-6 backdrop-blur-sm">
        <div className="space-y-4">
          <div>
            <label className="block text-slate-500 font-bold mb-2 text-sm uppercase tracking-wide">年級</label>
            <div className="grid grid-cols-6 gap-2">
              {GRADES.map(g => (
                <button 
                  key={g} 
                  onClick={() => setStudentInfo({...studentInfo, grade: g})} 
                  className={`aspect-square rounded-xl font-bold text-lg transition-all transform active:scale-95 ${
                    studentInfo.grade === g 
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200 scale-105' 
                      : 'bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 border border-slate-100'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-slate-500 font-bold mb-2 text-sm uppercase tracking-wide">
              班別 (目前選擇: <span className="text-pink-500 font-black">{studentInfo.classVal}</span>)
            </label>
            <div className="grid grid-cols-3 gap-3">
              {CLASSES.map(c => (
                <button 
                  key={c} 
                  onClick={() => setStudentInfo({...studentInfo, classVal: c})} 
                  className={`py-3 rounded-xl font-bold text-lg transition-all active:scale-95 ${
                    studentInfo.classVal === c 
                      ? 'bg-pink-500 text-white shadow-lg shadow-pink-200 scale-105' 
                      : 'bg-slate-50 text-slate-400 hover:bg-pink-50 hover:text-pink-500 border border-slate-100'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-slate-500 font-bold mb-2 text-sm uppercase tracking-wide">學號</label>
            <div className="relative group">
              <select 
                value={studentInfo.number} 
                onChange={(e) => setStudentInfo({...studentInfo, number: parseInt(e.target.value)})} 
                className="w-full p-4 bg-white border-2 border-indigo-100 rounded-xl text-xl font-bold text-center text-slate-700 focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 outline-none appearance-none cursor-pointer transition-all hover:border-indigo-300"
              >
                {STUDENT_NUMBERS.map(n => (<option key={n} value={n}>{n} 號</option>))}
              </select>
              <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-indigo-300 group-hover:text-indigo-500 transition-colors">
                <ChevronDown className="w-6 h-6" />
              </div>
            </div>
          </div>
        </div>

        <button 
          onClick={() => setView('menu')} 
          className="w-full py-4 bg-indigo-600 text-white text-xl font-bold rounded-2xl shadow-xl shadow-indigo-200 hover:bg-indigo-700 hover:scale-[1.02] transition-all active:scale-95 flex items-center justify-center gap-2"
        >
          <span>登入並開始</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      <GrowthQuote />
      
      <button 
        onClick={() => { setView('teacher'); }} 
        className="text-slate-400 text-sm font-medium hover:text-indigo-600 transition-colors flex items-center gap-1 px-4 py-2 rounded-lg hover:bg-indigo-50"
      >
        <Lock className="w-3 h-3" /> 老師專用區
      </button>
    </div>
  );

  const renderMenu = () => (
    <div className="flex flex-col items-center w-full space-y-6 animate-fade-in">
      <div className="w-full flex justify-between items-center bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-100 p-2 rounded-full text-indigo-600">
            <User className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">STUDENT</span>
            <span className="text-sm font-bold text-slate-700">{studentInfo.grade}{studentInfo.classVal} 班 {studentInfo.number} 號</span>
          </div>
        </div>
        <button onClick={() => setView('login')} className="text-slate-400 hover:text-red-500 transition-colors p-2 hover:bg-red-50 rounded-full">
          <RotateCcw className="w-5 h-5" />
        </button>
      </div>
      
      <div className="bg-white p-6 rounded-3xl shadow-xl w-full border border-slate-100 space-y-6">
        <div>
          <label className="flex items-center gap-2 text-slate-700 font-bold mb-3 text-sm">
            <Table className="w-4 h-4 text-indigo-500"/> 選擇題型
          </label>
          <div className="grid grid-cols-2 gap-3">
            {DIGIT_OPTIONS.map((opt, idx) => (
              <button 
                key={idx} 
                onClick={() => {
                  setDigitConfig({a: opt.a, b: opt.b});
                  if (opt.a === 1 && opt.b === 1) {
                      setCarryConfig({ allow: false, count: 0 });
                  } else {
                      setCarryConfig(prev => ({...prev, count: 'any'}));
                  }
                }}
                className={`p-3 rounded-xl font-bold text-sm transition-all border-2 ${
                  digitConfig.a === opt.a && digitConfig.b === opt.b 
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-md ring-2 ring-indigo-100' 
                    : 'bg-white text-slate-500 border-slate-100 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
           <label className="flex items-center gap-2 text-slate-700 font-bold mb-3 text-sm">
             <Brain className="w-4 h-4 text-indigo-500"/> 難度設定
           </label>
           <div className="flex gap-3">
             <button 
               onClick={() => setCarryConfig({ allow: false, count: 0 })}
               className={`flex-1 py-3 rounded-xl font-bold border-2 transition-all ${
                 !carryConfig.allow 
                   ? 'bg-emerald-500 text-white border-emerald-500 shadow-md' 
                   : 'bg-white text-slate-400 border-slate-100 hover:border-emerald-200 hover:text-emerald-600'
               }`}
             >
               Level 1 <span className="text-xs font-normal opacity-80 block">不進位</span>
             </button>
             <button 
               onClick={() => setCarryConfig({ allow: true, count: 'any' })}
               className={`flex-1 py-3 rounded-xl font-bold border-2 transition-all ${
                 carryConfig.allow 
                   ? 'bg-rose-500 text-white border-rose-500 shadow-md' 
                   : 'bg-white text-slate-400 border-slate-100 hover:border-rose-200 hover:text-rose-600'
               }`}
             >
               Level 2 <span className="text-xs font-normal opacity-80 block">進位</span>
             </button>
           </div>
        </div>

        {carryConfig.allow && (
          <div className="animate-fade-in bg-rose-50/50 p-4 rounded-2xl border border-rose-100">
             <label className="flex items-center gap-2 text-rose-700 font-bold mb-3 text-xs">
               <Settings className="w-3 h-3"/> 指定進位次數
             </label>
             <div className="flex flex-wrap gap-2">
               <button 
                 onClick={() => setCarryConfig({...carryConfig, count: 'any'})}
                 className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                   carryConfig.count === 'any' 
                     ? 'bg-rose-500 text-white border-rose-500' 
                     : 'bg-white text-rose-400 border-rose-200 hover:bg-rose-50'
                 }`}
               >
                 隨機
               </button>
               {Array.from({length: Math.max(digitConfig.a, digitConfig.b)}).map((_, i) => {
                 const count = i + 1;
                 return (
                   <button 
                     key={count}
                     onClick={() => setCarryConfig({...carryConfig, count: count})}
                     className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                       carryConfig.count === count 
                         ? 'bg-rose-500 text-white border-rose-500' 
                         : 'bg-white text-rose-400 border-rose-200 hover:bg-rose-50'
                     }`}
                   >
                     進{count}次
                   </button>
                 )
               })}
             </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4">
          <div>
             <label className="block text-slate-700 font-bold mb-2 text-sm">題目顯示</label>
             <div className="flex bg-slate-100 p-1 rounded-xl">
               <button 
                 onClick={() => setLayoutMode('horizontal')} 
                 className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                   layoutMode === 'horizontal' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'
                 }`}
               >
                 <ArrowRight className="w-4 h-4"/> 橫式
               </button>
               <button 
                 onClick={() => setLayoutMode('vertical')} 
                 className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                   layoutMode === 'vertical' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'
                 }`}
               >
                 <ArrowDown className="w-4 h-4"/> 直式
               </button>
             </div>
          </div>
          <div>
             <label className="block text-slate-700 font-bold mb-2 text-sm">作答模式</label>
             <div className="flex bg-slate-100 p-1 rounded-xl">
               <button 
                 onClick={() => setGameMode('mc')} 
                 className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${
                   gameMode === 'mc' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'
                 }`}
               >
                 選擇題
               </button>
               <button 
                 onClick={() => setGameMode('input')} 
                 className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${
                   gameMode === 'input' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'
                 }`}
               >
                 填數字
               </button>
             </div>
          </div>
        </div>

      </div>
      
      <button 
        onClick={startGame} 
        className="w-full py-4 bg-indigo-600 text-white text-2xl font-bold rounded-2xl shadow-xl shadow-indigo-200 hover:bg-indigo-700 hover:scale-[1.02] transition-all active:scale-95"
      >
        開始挑戰！
      </button>
    </div>
  );

  const renderGame = () => {
    const currentQ = questions[currentQuestionIndex];
    const isShowingResult = feedback !== null;

    return (
      <div className="flex flex-col h-full w-full animate-fade-in">
        <div className="flex justify-between items-center bg-white p-3 rounded-2xl shadow-sm border border-slate-100 mb-4">
          <div className="flex items-center gap-2 px-3 py-1 bg-amber-50 rounded-lg text-amber-600 font-bold">
            <Trophy className="w-4 h-4" />
            <span>{score}</span>
          </div>
          <div className="text-sm font-bold text-slate-400">
            Q {currentQuestionIndex + 1} / {questionCount}
          </div>
          <div className={`flex items-center gap-1 px-3 py-1 rounded-lg font-bold transition-all ${combo > 1 ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-50 text-slate-300'}`}>
            <Star className={`w-4 h-4 ${combo > 1 ? 'fill-current' : ''}`} />
            <span>{combo}</span>
          </div>
        </div>

        <div className="flex-1 flex flex-col justify-center mb-6">
          <div className={`bg-white rounded-3xl shadow-xl w-full border-b-8 p-8 flex flex-col items-center justify-center min-h-[240px] transition-all duration-300 relative ${
            feedback === 'correct' ? 'border-emerald-400 ring-4 ring-emerald-50' : 
            feedback === 'wrong' ? 'border-rose-400 ring-4 ring-rose-50' : 
            'border-slate-200'
          }`}>
            {feedback && (
              <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 animate-bounce">
                {feedback === 'correct' ? 
                  <CheckCircle className="w-12 h-12 text-emerald-500 bg-white rounded-full shadow-lg" /> : 
                  <XCircle className="w-12 h-12 text-rose-500 bg-white rounded-full shadow-lg" />
                }
              </div>
            )}
            
            {layoutMode === 'horizontal' ? (
              <div className="text-center">
                <div className="flex items-center justify-center gap-4 text-5xl md:text-6xl font-black text-slate-700 font-mono mb-6">
                  <span>{currentQ.num1}</span>
                  <span className="text-rose-400">+</span>
                  <span>{currentQ.num2}</span>
                </div>
                <div className={`text-4xl font-bold font-mono transition-colors ${isShowingResult ? 'text-indigo-600' : 'text-slate-300'}`}>
                   {isShowingResult ? `= ${currentQ.ans}` : '= ?'}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-end font-mono text-5xl md:text-6xl font-black text-slate-700 transform scale-110">
                 <div className="leading-none tracking-widest mr-2">{currentQ.num1}</div>
                 <div className="flex items-center justify-end w-full border-b-[6px] border-slate-700 my-2 pr-2 relative">
                    <span className="absolute left-[-40px] bottom-2 text-4xl text-rose-400 font-bold">+</span>
                    <span className="leading-none tracking-widest">{currentQ.num2}</span>
                 </div>
                 <div className={`tracking-widest mt-2 mr-2 ${isShowingResult ? 'text-indigo-600' : 'text-slate-200'}`}>
                    {isShowingResult ? currentQ.ans : (userAnswer || '?')}
                 </div>
              </div>
            )}
            
            {feedback === 'wrong' && <div className="mt-4 text-rose-500 font-bold animate-pulse">正確答案: {currentQ.ans}</div>}
            
            {gameMode === 'input' && layoutMode === 'vertical' && !feedback && (
                <div className="absolute top-4 right-4 text-xs text-slate-300 font-bold bg-slate-50 px-2 py-1 rounded border border-slate-100">
                    從個位輸入 &larr;
                </div>
            )}
          </div>
        </div>

        <div className="w-full">
          {gameMode === 'mc' ? (
            <div className="grid grid-cols-2 gap-4">
              {currentQ.options.map((opt, idx) => {
                let style = "bg-white text-slate-600 border-b-4 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50";
                if (feedback) {
                  if (opt === currentQ.ans) style = "bg-emerald-500 text-white border-emerald-700";
                  else if (parseInt(userAnswer) === opt) style = "bg-rose-500 text-white border-rose-700 opacity-50";
                  else style = "bg-slate-100 text-slate-300 border-transparent shadow-none";
                }
                return (
                  <button 
                    key={idx} 
                    disabled={!!feedback} 
                    onClick={() => { setUserAnswer(opt); handleAnswer(opt); }} 
                    className={`h-24 rounded-2xl text-3xl font-black shadow-md transition-all active:scale-95 disabled:cursor-default ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="w-full">
              {layoutMode === 'horizontal' && (
                  <div className={`w-full h-20 bg-white rounded-2xl border-4 flex items-center justify-center text-4xl font-bold mb-4 shadow-inner ${
                    feedback === 'correct' ? 'border-emerald-400 text-emerald-600' : 
                    feedback === 'wrong' ? 'border-rose-400 text-rose-600' : 
                    'border-indigo-100 text-slate-700'
                  }`}>
                    {feedback ? currentQ.ans : (userAnswer || <span className="text-slate-200">?</span>)}
                  </div>
              )}
              
              <div className="grid grid-cols-3 gap-3">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                  <button key={n} onClick={() => handleKeypadInput(n)} className="h-16 bg-white rounded-xl text-2xl font-bold text-slate-600 shadow-[0_4px_0_0_rgba(203,213,225,1)] active:shadow-none active:translate-y-1 border border-slate-200 transition-all">{n}</button>
                ))}
                <button onClick={() => handleKeypadInput('del')} className="h-16 bg-rose-50 rounded-xl text-xl font-bold text-rose-500 shadow-[0_4px_0_0_rgba(253,164,175,1)] active:shadow-none active:translate-y-1 border border-rose-100 transition-all"><Eraser className="w-6 h-6"/></button>
                <button onClick={() => handleKeypadInput(0)} className="h-16 bg-white rounded-xl text-2xl font-bold text-slate-600 shadow-[0_4px_0_0_rgba(203,213,225,1)] active:shadow-none active:translate-y-1 border border-slate-200 transition-all">0</button>
                <button onClick={() => handleKeypadInput('submit')} className="h-16 bg-indigo-600 rounded-xl text-xl font-bold text-white shadow-[0_4px_0_0_rgba(79,70,229,1)] active:shadow-none active:translate-y-1 transition-all">OK</button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ★ 完全復刻乘法 App 的 renderResult 介面
  const renderResult = () => {
    const resultMsg = getFeedback(score, questionCount); 
    const percentage = Math.round((score / questionCount) * 100);
    const carryStr = !carryConfig.allow ? '不進位' : (carryConfig.count === 'any' ? '隨機進位' : `進位${carryConfig.count}次`);
    
    return (
      <div className="flex flex-col h-full w-full animate-fade-in">
        {/* 分數卡片區 - 復刻乘法 App */}
        <div className="text-center mb-6">
          <h2 className="text-3xl font-black text-slate-800 mb-4">{resultMsg}</h2>
          <div className="flex gap-3 justify-center">
            <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm w-24">
              <div className="text-xs text-slate-400 font-bold uppercase">分數</div>
              <div className="text-2xl font-black text-indigo-600">{score}/{questionCount}</div>
            </div>
            <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm w-24">
              <div className="text-xs text-slate-400 font-bold uppercase">準確</div>
              <div className={`text-2xl font-black ${percentage >= 80 ? 'text-emerald-500' : 'text-amber-500'}`}>{percentage}%</div>
            </div>
            <div className="bg-white p-3 rounded-2xl border border-slate-100 shadow-sm w-24">
              <div className="text-xs text-slate-400 font-bold uppercase">時間</div>
              <div className="text-2xl font-black text-blue-500">{gameDuration}s</div>
            </div>
          </div>
        </div>

        {/* 龍虎榜 */}
        <div className="flex-1 bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-500" />
              <span className="font-bold text-slate-700">{studentInfo.grade}年級龍虎榜</span>
            </div>
            {/* 題型標籤 - 灰色底 */}
            <span className="text-xs font-mono font-bold bg-white px-2 py-1 rounded border border-slate-200 text-slate-500">
              {digitConfig.a}位+{digitConfig.b}位 | {carryStr}
            </span>
          </div>
          
          {/* 篩選器 */}
          <div className="p-2 border-b border-slate-100">
             <select 
               value={filterClass} 
               onChange={(e) => setFilterClass(e.target.value)} 
               className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-600 focus:outline-none focus:border-indigo-300"
             >
                <option value="my_class">本班 ({studentInfo.classVal})</option>
                <option value="all">全級</option>
                {CLASSES.map(c => <option key={c} value={c}>{c}班</option>)}
             </select>
          </div>

          {/* 排行榜列表 */}
          <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
            {leaderboard.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                <Trophy className="w-8 h-8 opacity-20" />
                <span className="text-sm">暫無紀錄，快來挑戰！</span>
              </div>
            ) : (
              leaderboard.map((entry, idx) => {
                const isMe = getClassName(entry) === studentInfo.classVal && entry.number === studentInfo.number;
                return (
                  <div key={idx} className={`flex items-center justify-between p-3 rounded-xl border ${
                    isMe ? 'bg-indigo-50 border-indigo-200' : 'bg-white border-slate-100'
                  }`}>
                    <div className="flex items-center gap-3">
                      {/* 排名圈圈：金、銀、銅、藍 */}
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                        idx === 0 ? 'bg-amber-400' : idx === 1 ? 'bg-slate-400' : idx === 2 ? 'bg-orange-400' : 'bg-indigo-100 text-indigo-500'
                      }`}>
                        {idx + 1}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-700">
                          {getClassName(entry)}班 {entry.number}號
                          {isMe && <span className="ml-1 text-[10px] bg-indigo-600 text-white px-1.5 py-0.5 rounded-full">我</span>}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">{formatTime(entry.duration)}</span>
                      </div>
                    </div>
                    {/* 分數顯示 */}
                    <div className="font-mono font-bold text-indigo-600 text-lg">{entry.score}</div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-6">
          <button onClick={startGame} className="py-4 bg-indigo-600 text-white font-bold rounded-2xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 active:scale-95 transition-all flex items-center justify-center gap-2">
            <RotateCcw className="w-5 h-5" /> 再玩一次
          </button>
          <button onClick={() => setView('menu')} className="py-4 bg-white text-slate-600 font-bold rounded-2xl border-2 border-slate-100 hover:bg-slate-50 active:scale-95 transition-all flex items-center justify-center gap-2">
            <Settings className="w-5 h-5" /> 選單
          </button>
        </div>
      </div>
    );
  };

  const renderTeacherView = () => (
    <div className="flex flex-col h-full w-full animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
          <div className="bg-indigo-100 p-2 rounded-xl text-indigo-600"><Table className="w-6 h-6" /></div>
          加法後台管理
        </h2>
        <button onClick={() => setView('login')} className="px-4 py-2 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50">返回</button>
      </div>

      <div className="bg-rose-50 border border-rose-100 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div className="flex gap-4">
          <div className="bg-white p-3 rounded-xl border border-rose-100 text-rose-500"><Calendar className="w-6 h-6" /></div>
          <div>
            <h3 className="font-bold text-rose-700 text-lg">新學年設定</h3>
            <p className="text-rose-600/80 text-sm">每年的 9 月 1 日或學期開始前使用 (需輸入密碼)</p>
          </div>
        </div>
        <button onClick={handleResetData} className="px-5 py-3 bg-rose-500 text-white font-bold rounded-xl hover:bg-rose-600 shadow-md active:scale-95 flex items-center gap-2 whitespace-nowrap">
          <Trash2 className="w-4 h-4" /> 執行重置
        </button>
      </div>

      <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden flex flex-col flex-1">
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
          <div className="text-sm font-bold text-slate-500 flex items-center gap-2">
            <span className="w-2 h-2 bg-emerald-400 rounded-full"></span>
            共 {reportData.length} 筆記錄
          </div>
          <button onClick={() => downloadCSV(reportData)} className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white text-sm font-bold rounded-xl hover:bg-emerald-600 transition-all shadow-sm">
            <Download className="w-4 h-4" /> 下載 CSV
          </button>
        </div>

        <div className="flex-1 overflow-auto custom-scrollbar">
          {loadingReport ? (
            <div className="h-full flex items-center justify-center text-slate-400 gap-2"><div className="w-6 h-6 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div> 載入中...</div>
          ) : reportData.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-2">
              <Table className="w-12 h-12 opacity-20" />
              <span>暫無數據</span>
            </div>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 font-bold sticky top-0 shadow-sm">
                <tr>
                  <th className="p-4">時間</th>
                  <th className="p-4">學生</th>
                  <th className="p-4">題型</th>
                  <th className="p-4 text-right">成績</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportData.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4 text-xs text-slate-400 font-mono">
                      {row.timestamp ? new Date(row.timestamp.seconds * 1000).toLocaleString('zh-HK') : '-'}
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-slate-700">{row.grade}{getClassName(row)} {row.number}號</div>
                      <div className="text-xs text-slate-400 bg-slate-100 inline-block px-1.5 py-0.5 rounded mt-1">{row.mode === 'mc' ? '選擇題' : '填空題'}</div>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col gap-1">
                        <span className="font-mono font-bold text-indigo-600 text-xs bg-indigo-50 px-2 py-1 rounded w-fit">
                          {row.digits ? `${row.digits.a}位+${row.digits.b}位` : '舊制'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {row.carryConfig ? (row.carryConfig.allow ? `進${row.carryConfig.count === 'any' ? '?' : row.carryConfig.count}` : '不進') : '-'}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <div className="font-black text-slate-700 text-lg">{row.score}<span className="text-slate-300 text-sm font-normal">/{row.total}</span></div>
                      <div className="text-xs text-slate-400 font-mono">{row.duration ? `${row.duration}s` : '-'}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 p-2 md:p-4 font-sans flex items-center justify-center selection:bg-indigo-100">
      <div className={`w-full bg-white/60 backdrop-blur-xl rounded-[2rem] shadow-2xl border border-white p-4 md:p-6 flex flex-col overflow-y-auto no-scrollbar transition-all duration-500 
        ${view === 'teacher' ? 'max-w-4xl h-[90vh]' : 'max-w-lg h-[85vh] md:h-[850px] max-h-[95vh]'}`}>
        
        {view === 'login' && renderLogin()}
        {view === 'menu' && renderMenu()}
        {view === 'game' && renderGame()}
        {view === 'result' && renderResult()}
        {view === 'teacher' && renderTeacherView()}
      </div>
      <style>{`
        @keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fade-in 0.4s ease-out forwards; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 20px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background-color: #94a3b8; }
      `}</style>
      
      {view === 'login' && (
        <footer className="fixed bottom-4 text-slate-400 text-xs font-medium tracking-wide">
          <p>© 2025 真鐸學校 數學科 | 加法城堡</p>
        </footer>
      )}
    </div>
  );
}