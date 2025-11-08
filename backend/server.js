//server.js - Node.js Backend
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/personal-assistant', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

// Schemas
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, unique: true, required: true },
  schedule: { type: Object, default: {} },
  createdAt: { type: Date, default: Date.now }
});

const TaskSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  difficulty: { type: String, enum: ['kolay', 'orta', 'zor'], default: 'orta' },
  completed: { type: Boolean, default: false },
  completedAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

const ChatSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['user', 'assistant'], required: true },
  text: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);
const Task = mongoose.model('Task', TaskSchema);
const Chat = mongoose.model('Chat', ChatSchema);

// ============ USER ROUTES ============

// Yeni kullanıcı oluştur veya mevcut kullanıcıyı getir
app.post('/api/users', async (req, res) => {
  try {
    const { name, email } = req.body;
    
    let user = await User.findOne({ email });
    
    if (!user) {
      user = new User({ name, email });
      await user.save();
    }
    
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Kullanıcı bilgilerini güncelle
app.put('/api/users/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const updates = req.body;
    
    const user = await User.findByIdAndUpdate(userId, updates, { new: true });
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Kullanıcı bilgilerini getir
app.get('/api/users/:userId', async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============ TASK ROUTES ============

// Tüm görevleri getir
app.get('/api/tasks/:userId', async (req, res) => {
  try {
    const tasks = await Task.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json({ success: true, tasks });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Yeni görev ekle
app.post('/api/tasks', async (req, res) => {
  try {
    const { userId, title, difficulty } = req.body;
    
    const task = new Task({
      userId,
      title,
      difficulty: difficulty || 'orta'
    });
    
    await task.save();
    res.json({ success: true, task });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Görevi tamamla
app.put('/api/tasks/:taskId/complete', async (req, res) => {
  try {
    const task = await Task.findByIdAndUpdate(
      req.params.taskId,
      { completed: true, completedAt: new Date() },
      { new: true }
    );
    res.json({ success: true, task });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Görevi sil
app.delete('/api/tasks/:taskId', async (req, res) => {
  try {
    await Task.findByIdAndDelete(req.params.taskId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============ CHAT ROUTES ============

// Sohbet geçmişini getir
app.get('/api/chats/:userId', async (req, res) => {
  try {
    const chats = await Chat.find({ userId: req.params.userId })
      .sort({ timestamp: 1 })
      .limit(100);
    res.json({ success: true, chats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Yeni mesaj ekle
app.post('/api/chats', async (req, res) => {
  try {
    const { userId, type, text } = req.body;
    
    const chat = new Chat({
      userId,
      type,
      text
    });
    
    await chat.save();
    
    // AI cevabı oluştur (basit versiyon)
    if (type === 'user') {
      const aiResponse = generateAIResponse(text);
      const assistantChat = new Chat({
        userId,
        type: 'assistant',
        text: aiResponse
      });
      await assistantChat.save();
      
      res.json({ 
        success: true, 
        userChat: chat, 
        assistantChat 
      });
    } else {
      res.json({ success: true, chat });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Basit AI cevap üreteci
function generateAIResponse(userMessage) {
  const msg = userMessage.toLowerCase();
  
  if (msg.includes('merhaba') || msg.includes('selam')) {
    return 'Merhaba! Size nasıl yardımcı olabilirim? 😊';
  } else if (msg.includes('görev') || msg.includes('iş')) {
    return 'Görevlerinizi yönetmenize yardımcı olabilirim! Yeni bir görev eklemek ister misiniz? 📝';
  } else if (msg.includes('teşekkür')) {
    return 'Rica ederim! Size yardımcı olmak benim için bir zevk 💙';
  } else if (msg.includes('nasıl') || msg.includes('naber')) {
    return 'Ben harikayım, teşekkürler! Sizin için buradayım. Ne yapmak istersiniz? 🌟';
  } else if (msg.includes('motivasyon') || msg.includes('yardım')) {
    return 'Sizi motive etmek için buradayım! Küçük adımlarla büyük başarılara ulaşabilirsiniz 💪';
  } else {
    return 'Anlıyorum! Size nasıl yardımcı olabilirim? Görev eklemek, program planlamak veya sadece sohbet etmek isterseniz buradayım! 🎯';
  }
}

// İstatistikler
app.get('/api/stats/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;
    
    const totalTasks = await Task.countDocuments({ userId });
    const completedTasks = await Task.countDocuments({ userId, completed: true });
    const pendingTasks = await Task.countDocuments({ userId, completed: false });
    
    const successRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    
    res.json({
      success: true,
      stats: {
        total: totalTasks,
        completed: completedTasks,
        pending: pendingTasks,
        successRate
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`http://localhost:${PORT}`);
});