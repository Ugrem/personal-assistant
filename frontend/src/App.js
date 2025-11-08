import React, { useState, useEffect } from 'react';
import { Sparkles, MessageCircle, CheckCircle, Clock, Gift, Calendar, TrendingUp, LogIn } from 'lucide-react';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function PersonalAssistant() {
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [userInput, setUserInput] = useState('');
  const [stats, setStats] = useState({ total: 0, completed: 0, pending: 0, successRate: 0 });
  const [loading, setLoading] = useState(false);
  
  const [showLogin, setShowLogin] = useState(true);
  const [loginName, setLoginName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');

  const handleLogin = async () => {
    if (!loginName || !loginEmail) {
      alert('Lütfen isim ve email girin!');
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: loginName, email: loginEmail })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setUser(data.user);
        setShowLogin(false);
        localStorage.setItem('userId', data.user._id);
        loadUserData(data.user._id);
      }
    } catch (error) {
      console.error('Login error:', error);
      alert('Giriş yapılamadı. Backend çalışıyor mu?');
    } finally {
      setLoading(false);
    }
  };

  const loadUserData = async (userId) => {
    try {
      const tasksRes = await fetch(`${API_URL}/tasks/${userId}`);
      const tasksData = await tasksRes.json();
      if (tasksData.success) setTasks(tasksData.tasks);

      const chatsRes = await fetch(`${API_URL}/chats/${userId}`);
      const chatsData = await chatsRes.json();
      if (chatsData.success) {
        const formattedChats = chatsData.chats.map(chat => ({
          type: chat.type,
          text: chat.text,
          time: new Date(chat.timestamp).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
        }));
        setChatMessages(formattedChats);
      }

      const statsRes = await fetch(`${API_URL}/stats/${userId}`);
      const statsData = await statsRes.json();
      if (statsData.success) setStats(statsData.stats);
      
    } catch (error) {
      console.error('Load data error:', error);
    }
  };

  useEffect(() => {
    const savedUserId = localStorage.getItem('userId');
    if (savedUserId) {
      fetch(`${API_URL}/users/${savedUserId}`)
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setUser(data.user);
            setShowLogin(false);
            loadUserData(savedUserId);
          }
        })
        .catch(() => setShowLogin(true));
    }
  }, []);

  const addTask = async () => {
    const taskTitle = prompt('Görev adını girin:');
    if (!taskTitle) return;

    const difficulty = prompt('Bu görev ne kadar zor? (kolay/orta/zor)') || 'orta';
    
    try {
      const response = await fetch(`${API_URL}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user._id,
          title: taskTitle,
          difficulty
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setTasks([data.task, ...tasks]);
        loadUserData(user._id);
        
        const newMsg = {
          type: 'assistant',
          text: `Yeni görev eklendi: "${taskTitle}" 🎯 Harika! Bunu da başaracağınıza eminim!`,
          time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
        };
        setChatMessages([...chatMessages, newMsg]);
      }
    } catch (error) {
      console.error('Add task error:', error);
      alert('Görev eklenemedi!');
    }
  };

  const completeTask = async (taskId) => {
    const task = tasks.find(t => t._id === taskId);
    if (!task) return;

    try {
      const response = await fetch(`${API_URL}/tasks/${taskId}/complete`, {
        method: 'PUT'
      });
      
      const data = await response.json();
      
      if (data.success) {
        setTasks(tasks.map(t => t._id === taskId ? data.task : t));
        loadUserData(user._id);
        
        const rewards = [
          `Harika! "${task.title}" tamamlandı! 🎉 Kendinize küçük bir hediye alın belki?`,
          `Süpersiniz! "${task.title}" bitti! 💪 Bu başarıyı kutlayın!`,
          `Bravo! Bu kadar emek için kendinize bir şey alın! 🎁`,
        ];
        
        const reward = {
          type: 'assistant',
          text: rewards[Math.floor(Math.random() * rewards.length)],
          time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
        };
        setChatMessages([...chatMessages, reward]);
      }
    } catch (error) {
      console.error('Complete task error:', error);
    }
  };

  const deleteTask = async (taskId) => {
    try {
      await fetch(`${API_URL}/tasks/${taskId}`, { method: 'DELETE' });
      setTasks(tasks.filter(t => t._id !== taskId));
      loadUserData(user._id);
    } catch (error) {
      console.error('Delete task error:', error);
    }
  };

  const handleChatSubmit = async (e) => {
    e.preventDefault();
    if (!userInput.trim()) return;

    const userMsg = {
      type: 'user',
      text: userInput,
      time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages([...chatMessages, userMsg]);

    try {
      const response = await fetch(`${API_URL}/chats`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user._id,
          type: 'user',
          text: userInput
        })
      });
      
      const data = await response.json();
      
      if (data.success && data.assistantChat) {
        const assistantMsg = {
          type: 'assistant',
          text: data.assistantChat.text,
          time: new Date(data.assistantChat.timestamp).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
        };
        setChatMessages(prev => [...prev, assistantMsg]);
      }
    } catch (error) {
      console.error('Chat error:', error);
    }

    setUserInput('');
  };

  const getDifficultyColor = (difficulty) => {
    switch(difficulty) {
      case 'kolay': return 'bg-green-100 text-green-700';
      case 'zor': return 'bg-red-100 text-red-700';
      default: return 'bg-yellow-100 text-yellow-700';
    }
  };

  const pendingTasks = tasks.filter(t => !t.completed);
  const completedTasks = tasks.filter(t => t.completed);

  if (showLogin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full">
          <div className="text-center mb-6">
            <Sparkles className="mx-auto text-purple-500 mb-4" size={48} />
            <h1 className="text-3xl font-bold text-gray-800">Kişisel Asistanınız</h1>
            <p className="text-gray-600 mt-2">Giriş yapın ve başlayalım!</p>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">İsminiz</label>
              <input
                type="text"
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                placeholder="Ahmet Yılmaz"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="ahmet@ornek.com"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            
            <button
              onClick={handleLogin}
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white py-3 rounded-lg hover:shadow-lg transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <LogIn size={20} />
              {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50">
      <div className="container mx-auto p-4 max-w-6xl">
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
                <Sparkles className="text-purple-500" />
                Merhaba {user?.name}!
              </h1>
              <p className="text-gray-600 mt-2">Size özel motivasyon ve görev yönetimi</p>
            </div>
            <button
              onClick={() => {
                localStorage.removeItem('userId');
                setShowLogin(true);
                setUser(null);
              }}
              className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition"
            >
              Çıkış
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white p-4 rounded-xl shadow-lg">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-3 rounded-lg">
                <Clock className="text-blue-600" />
              </div>
              <div>
                <p className="text-gray-600 text-sm">Bekleyen</p>
                <p className="text-2xl font-bold text-gray-800">{stats.pending}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-lg">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-3 rounded-lg">
                <CheckCircle className="text-green-600" />
              </div>
              <div>
                <p className="text-gray-600 text-sm">Tamamlanan</p>
                <p className="text-2xl font-bold text-gray-800">{stats.completed}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl shadow-lg">
            <div className="flex items-center gap-3">
              <div className="bg-purple-100 p-3 rounded-lg">
                <TrendingUp className="text-purple-600" />
              </div>
              <div>
                <p className="text-gray-600 text-sm">Başarı</p>
                <p className="text-2xl font-bold text-gray-800">%{stats.successRate}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="bg-white rounded-2xl shadow-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-gray-800">Görevlerim</h2>
                <button
                  onClick={addTask}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg hover:shadow-lg transition"
                >
                  + Görev Ekle
                </button>
              </div>

              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {pendingTasks.length === 0 && completedTasks.length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    <Calendar className="mx-auto mb-4" size={48} />
                    <p>Henüz görev yok. Hadi başlayalım! 🚀</p>
                  </div>
                )}

                {pendingTasks.map(task => (
                  <div key={task._id} className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-xl border-l-4 border-purple-500">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-800">{task.title}</h3>
                        <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-medium ${getDifficultyColor(task.difficulty)}`}>
                          {task.difficulty}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => completeTask(task._id)}
                          className="bg-green-500 text-white p-2 rounded-lg hover:bg-green-600 transition"
                        >
                          <CheckCircle size={20} />
                        </button>
                        <button
                          onClick={() => deleteTask(task._id)}
                          className="bg-red-500 text-white p-2 rounded-lg hover:bg-red-600 transition"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {completedTasks.length > 0 && (
                  <div className="mt-6">
                    <h3 className="text-lg font-semibold text-gray-700 mb-3 flex items-center gap-2">
                      <Gift className="text-green-500" />
                      Tamamlananlar
                    </h3>
                    {completedTasks.map(task => (
                      <div key={task._id} className="bg-green-50 p-3 rounded-lg mb-2 opacity-75">
                        <p className="line-through text-gray-600">{task.title}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-6 flex flex-col h-[600px]">
            <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <MessageCircle className="text-purple-500" />
              Asistan Sohbeti
            </h2>

            <div className="flex-1 overflow-y-auto mb-4 space-y-3 pr-2">
              {chatMessages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] p-3 rounded-2xl ${
                    msg.type === 'user' 
                      ? 'bg-purple-500 text-white rounded-br-none' 
                      : 'bg-gray-100 text-gray-800 rounded-bl-none'
                  }`}>
                    <p className="text-sm">{msg.text}</p>
                    <p className="text-xs mt-1 opacity-70">{msg.time}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleChatSubmit(e)}
                placeholder="Mesajınızı yazın..."
                className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button
                onClick={handleChatSubmit}
                className="bg-purple-500 text-white px-6 py-3 rounded-xl hover:bg-purple-600 transition"
              >
                Gönder
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}