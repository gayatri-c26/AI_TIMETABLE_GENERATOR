import React, { useState } from 'react';
import { Calendar, Clock, Users, BookOpen, MessageSquare, X, Send, ChevronRight, Check } from 'lucide-react';

const EduTimetablePro = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    { text: "Hi! I'm EduBot 🤖. Ask me about faculty, subjects, timings, or coordinators!", sender: 'bot' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  
  const [formData, setFormData] = useState({
    collegeName: '',
    department: '',
    hodName: '',
    coordinator: '',
    collegeStartTime: '09:30',
    sessionDuration: 55,
    meditationDuration: 10,
    lunchBreakStart: '12:30',
    lunchBreakDuration: 60,
    shortBreakStart: '14:55',
    shortBreakDuration: 15,
    collegeEndTime: '17:00',
    workingDays: [],
    theme: 'gradient-blue',
    classes: [],
    subjects: [],
    faculty: [],
    studentStrength: 60,
    labCapacity: 30
  });

  const [generatedTimetable, setGeneratedTimetable] = useState(null);

  const themes = [
    { value: 'gradient-blue', label: 'Ocean Blue', headerBg: 'from-blue-600 to-blue-800', cellBg: 'from-blue-50 to-blue-100' },
    { value: 'gradient-purple', label: 'Royal Purple', headerBg: 'from-purple-600 to-pink-600', cellBg: 'from-purple-50 to-pink-100' },
    { value: 'gradient-green', label: 'Forest Green', headerBg: 'from-green-600 to-teal-600', cellBg: 'from-green-50 to-teal-100' },
    { value: 'gradient-orange', label: 'Sunset Orange', headerBg: 'from-orange-600 to-red-600', cellBg: 'from-orange-50 to-red-100' }
  ];

  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const calculateBatches = () => {
    const numBatches = Math.ceil(formData.studentStrength / formData.labCapacity);
    const batches = [];
    const studentsPerBatch = Math.floor(formData.studentStrength / numBatches);
    const remainder = formData.studentStrength % numBatches;

    for (let i = 0; i < numBatches; i++) {
      const batchSize = studentsPerBatch + (i < remainder ? 1 : 0);
      batches.push({
        name: `A${i + 1}`,
        students: batchSize
      });
    }
    return batches;
  };

  const generateTimeSlots = () => {
    const slots = [];
    let currentTime = formData.collegeStartTime;
    
    const addMinutes = (time, minutes) => {
      const [hours, mins] = time.split(':').map(Number);
      const totalMinutes = hours * 60 + mins + minutes;
      const newHours = Math.floor(totalMinutes / 60);
      const newMins = totalMinutes % 60;
      return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`;
    };

    const formatTimeSlot = (start, duration) => {
      const end = addMinutes(start, duration);
      return `${start} - ${end}`;
    };

    slots.push({
      time: formatTimeSlot(currentTime, 5),
      type: 'special',
      label: '🇮🇳 National Anthem',
      isBreak: true
    });
    currentTime = addMinutes(currentTime, 5);

    slots.push({
      time: formatTimeSlot(currentTime, formData.sessionDuration),
      type: 'lecture',
      isBreak: false
    });
    currentTime = addMinutes(currentTime, formData.sessionDuration);

    slots.push({
      time: formatTimeSlot(currentTime, formData.meditationDuration),
      type: 'special',
      label: '🧘 Meditation',
      isBreak: true
    });
    currentTime = addMinutes(currentTime, formData.meditationDuration);

    const endMinutes = parseInt(formData.collegeEndTime.split(':')[0]) * 60 + parseInt(formData.collegeEndTime.split(':')[1]);
    
    while (true) {
      const currentMinutes = parseInt(currentTime.split(':')[0]) * 60 + parseInt(currentTime.split(':')[1]);
      
      if (currentMinutes >= endMinutes) break;

      if (currentTime === formData.lunchBreakStart) {
        slots.push({
          time: formatTimeSlot(currentTime, formData.lunchBreakDuration),
          type: 'special',
          label: '🍽️ Lunch Break',
          isBreak: true
        });
        currentTime = addMinutes(currentTime, formData.lunchBreakDuration);
        continue;
      }

      if (currentTime === formData.shortBreakStart) {
        slots.push({
          time: formatTimeSlot(currentTime, formData.shortBreakDuration),
          type: 'special',
          label: '☕ Short Break',
          isBreak: true
        });
        currentTime = addMinutes(currentTime, formData.shortBreakDuration);
        continue;
      }

      slots.push({
        time: formatTimeSlot(currentTime, formData.sessionDuration),
        type: 'lecture',
        isBreak: false
      });
      currentTime = addMinutes(currentTime, formData.sessionDuration);
    }

    return slots;
  };

  const allocateSubjects = (className, timeSlots) => {
    const slotsPerDay = {};
    const subjectTracker = {};
    
    formData.subjects.forEach(sub => {
      subjectTracker[sub.name] = {
        allocated: 0,
        required: sub.lecturesPerWeek,
        faculty: formData.faculty.find(f => f.subject === sub.name)?.name || 'TBA'
      };
    });

    formData.workingDays.forEach(day => {
      slotsPerDay[day] = [];
      
      timeSlots.forEach(slot => {
        if (slot.isBreak) {
          slotsPerDay[day].push({
            time: slot.time,
            subject: slot.label,
            faculty: '-',
            type: 'break'
          });
        } else {
          const availableSubjects = formData.subjects.filter(sub => 
            subjectTracker[sub.name].allocated < subjectTracker[sub.name].required
          );

          if (availableSubjects.length > 0) {
            const subject = availableSubjects[Math.floor(Math.random() * availableSubjects.length)];
            subjectTracker[subject.name].allocated++;
            
            slotsPerDay[day].push({
              time: slot.time,
              subject: subject.name,
              faculty: subjectTracker[subject.name].faculty,
              type: 'lecture'
            });
          } else {
            slotsPerDay[day].push({
              time: slot.time,
              subject: 'Free Period',
              faculty: '-',
              type: 'free'
            });
          }
        }
      });
    });

    return slotsPerDay;
  };

  const generateTimetable = () => {
    const timeSlots = generateTimeSlots();
    const timetable = {};
    
    formData.classes.forEach(cls => {
      timetable[`${cls.name} - Division ${cls.division}`] = allocateSubjects(cls.name, timeSlots);
    });

    setGeneratedTimetable(timetable);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const generateChatResponse = (message) => {
    const lowerMsg = message.toLowerCase();

    if (lowerMsg.includes('coordinator')) {
      return formData.coordinator 
        ? `The class coordinator is ${formData.coordinator}.`
        : "Coordinator information hasn't been added yet.";
    }

    if (lowerMsg.includes('hod') || lowerMsg.includes('head')) {
      return formData.hodName 
        ? `The Head of Department is ${formData.hodName} for ${formData.department}.`
        : "HOD information hasn't been added yet.";
    }

    if (lowerMsg.includes('who teaches') || lowerMsg.includes('faculty')) {
      const subject = formData.subjects.find(sub => lowerMsg.includes(sub.name.toLowerCase()));
      if (subject) {
        const faculty = formData.faculty.find(f => f.subject === subject.name);
        return faculty 
          ? `${faculty.name} teaches ${subject.name}. Available on: ${faculty.availability.join(', ')}.`
          : `${subject.name} is in curriculum but no faculty assigned yet.`;
      }
      
      if (formData.faculty.length > 0) {
        return `Faculty: ${formData.faculty.map(f => `${f.name} (${f.subject})`).join(', ')}`;
      }
      return "No faculty information added yet.";
    }

    if (lowerMsg.includes('timing') || lowerMsg.includes('schedule')) {
      return `College starts at ${formData.collegeStartTime}. Each session is ${formData.sessionDuration} mins. Meditation after first session. Lunch at ${formData.lunchBreakStart}. Short break at ${formData.shortBreakStart}.`;
    }

    if (lowerMsg.includes('subject')) {
      if (formData.subjects.length > 0) {
        return `Subjects: ${formData.subjects.map(s => `${s.name} (${s.lecturesPerWeek}/week)`).join(', ')}`;
      }
      return "No subjects added yet.";
    }

    if (lowerMsg.includes('batch') || lowerMsg.includes('lab')) {
      const batches = calculateBatches();
      return `Students are divided into ${batches.length} batches: ${batches.map(b => `${b.name} (${b.students} students)`).join(', ')}`;
    }

    if (lowerMsg.includes('hello') || lowerMsg.includes('hi')) {
      return "Hello! 👋 Ask me about faculty, subjects, timings, coordinator, or batches!";
    }

    return "I can help with faculty info, subjects, timings, coordinator details, and batch information. What would you like to know?";
  };

  const sendMessage = () => {
    if (!chatInput.trim()) return;
    
    setChatMessages(prev => [...prev, { text: chatInput, sender: 'user' }]);
    const response = generateChatResponse(chatInput);
    
    setTimeout(() => {
      setChatMessages(prev => [...prev, { text: response, sender: 'bot' }]);
    }, 500);
    
    setChatInput('');
  };

  const WelcomePage = () => (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 flex items-center justify-center p-6">
      <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-5xl w-full text-center">
        <h1 className="text-6xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">
          EduTimetable Pro
        </h1>
        <p className="text-2xl text-gray-700 mb-8">AI-Powered Academic Scheduling System</p>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 my-12">
          {[
            { icon: Calendar, label: 'Smart Scheduling', color: 'blue' },
            { icon: Users, label: 'Faculty Management', color: 'green' },
            { icon: BookOpen, label: 'Subject Allocation', color: 'orange' },
            { icon: Clock, label: 'Real-time Updates', color: 'purple' }
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div key={idx} className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl">
                <Icon className={`w-12 h-12 mx-auto text-${item.color}-600 mb-3`} />
                <p className="text-sm font-bold">{item.label}</p>
              </div>
            );
          })}
        </div>

        <button
          onClick={() => setCurrentStep(1)}
          className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-16 py-5 rounded-full text-xl font-bold hover:shadow-2xl transform hover:scale-105 transition-all inline-flex items-center gap-3"
        >
          Start Creating Timetable <ChevronRight />
        </button>
      </div>
    </div>
  );

  const CollegeDetailsPage = () => (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-2xl shadow-xl p-8">
        <h2 className="text-4xl font-bold text-gray-800 mb-8 text-center">Institution Details</h2>
        
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">College Name</label>
              <input
                type="text"
                value={formData.collegeName}
                onChange={(e) => setFormData({...formData, collegeName: e.target.value})}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:outline-none"
                placeholder="Enter college name"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Department</label>
              <input
                type="text"
                value={formData.department}
                onChange={(e) => setFormData({...formData, department: e.target.value})}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:outline-none"
                placeholder="e.g., Computer Science"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">HOD Name</label>
              <input
                type="text"
                value={formData.hodName}
                onChange={(e) => setFormData({...formData, hodName: e.target.value})}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:outline-none"
                placeholder="Head of Department"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Class Coordinator</label>
              <input
                type="text"
                value={formData.coordinator}
                onChange={(e) => setFormData({...formData, coordinator: e.target.value})}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:outline-none"
                placeholder="Coordinator name"
              />
            </div>
          </div>

          <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6">
            <h3 className="font-bold text-lg text-purple-800 mb-4">⏰ Timing Configuration</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Start Time (9:30)</label>
                <input
                  type="time"
                  value={formData.collegeStartTime}
                  onChange={(e) => setFormData({...formData, collegeStartTime: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Session (55 mins)</label>
                <input
                  type="number"
                  value={formData.sessionDuration}
                  onChange={(e) => setFormData({...formData, sessionDuration: parseInt(e.target.value)})}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Meditation (10 mins)</label>
                <input
                  type="number"
                  value={formData.meditationDuration}
                  onChange={(e) => setFormData({...formData, meditationDuration: parseInt(e.target.value)})}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Lunch Start</label>
                <input
                  type="time"
                  value={formData.lunchBreakStart}
                  onChange={(e) => setFormData({...formData, lunchBreakStart: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-green-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Lunch Duration (mins)</label>
                <input
                  type="number"
                  value={formData.lunchBreakDuration}
                  onChange={(e) => setFormData({...formData, lunchBreakDuration: parseInt(e.target.value)})}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-green-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Short Break (14:55)</label>
                <input
                  type="time"
                  value={formData.shortBreakStart}
                  onChange={(e) => setFormData({...formData, shortBreakStart: e.target.value})}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Duration (15 mins)</label>
                <input
                  type="number"
                  value={formData.shortBreakDuration}
                  onChange={(e) => setFormData({...formData, shortBreakDuration: parseInt(e.target.value)})}
                  className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">College End Time</label>
              <input
                type="time"
                value={formData.collegeEndTime}
                onChange={(e) => setFormData({...formData, collegeEndTime: e.target.value})}
                className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const WorkingDaysPage = () => (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-2xl shadow-xl p-8">
        <h2 className="text-4xl font-bold text-gray-800 mb-8 text-center">Working Days</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {weekDays.map(day => (
            <button
              key={day}
              onClick={() => {
                const days = formData.workingDays.includes(day)
                  ? formData.workingDays.filter(d => d !== day)
                  : [...formData.workingDays, day];
                setFormData({...formData, workingDays: days});
              }}
              className={`p-6 rounded-xl border-3 font-bold text-lg transition-all transform hover:scale-105 ${
                formData.workingDays.includes(day)
                  ? 'bg-gradient-to-br from-purple-600 to-pink-600 text-white shadow-xl'
                  : 'bg-white text-gray-700 border-2 border-gray-300'
              }`}
            >
              {formData.workingDays.includes(day) && <Check className="inline mr-2" size={20} />}
              {day}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const ThemeSelectionPage = () => (
    <div className="max-w-5xl mx-auto">
      <div className="bg-white rounded-2xl shadow-xl p-8">
        <h2 className="text-4xl font-bold text-gray-800 mb-8 text-center">Choose Theme</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {themes.map(theme => (
            <button
              key={theme.value}
              onClick={() => setFormData({...formData, theme: theme.value})}
              className={`p-6 rounded-2xl border-4 transition-all transform hover:scale-105 ${
                formData.theme === theme.value
                  ? 'border-purple-600 shadow-2xl'
                  : 'border-gray-200'
              }`}
            >
              <div className={`bg-gradient-to-br ${theme.headerBg} h-32 rounded-xl mb-4`}></div>
              <p className="font-bold text-lg">{theme.label}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const ClassSetupPage = () => {
    const [className, setClassName] = useState('');
    const [division, setDivision] = useState('');

    const addClass = () => {
      if (className && division) {
        setFormData({...formData, classes: [...formData.classes, { name: className, division }]});
        setClassName('');
        setDivision('');
      }
    };

    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h2 className="text-4xl font-bold text-gray-800 mb-8 text-center">Class Setup</h2>
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-6 mb-6">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <input
                type="text"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="Class (e.g., B.Tech 3rd Year)"
                className="px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:outline-none"
              />
              <input
                type="text"
                value={division}
                onChange={(e) => setDivision(e.target.value)}
                placeholder="Division (e.g., A)"
                className="px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-purple-500 focus:outline-none"
              />
            </div>
            <button
              onClick={addClass}
              className="w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-xl font-bold hover:shadow-lg"
            >
              Add Class
            </button>
          </div>

          <div className="space-y-3">
            {formData.classes.map((cls, idx) => (
              <div key={idx} className="bg-gradient-to-r from-blue-50 to-purple-50 p-5 rounded-xl flex justify-between items-center">
                <span className="font-bold text-lg">{cls.name} - Division {cls.division}</span>
                <button
                  onClick={() => setFormData({...formData, classes: formData.classes.filter((_, i) => i !== idx)})}
                  className="bg-red-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-600"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const SubjectSetupPage = () => {
    const [subjectName, setSubjectName] = useState('');
    const [lecturesPerWeek, setLecturesPerWeek] = useState(4);

    const addSubject = () => {
      if (subjectName) {
        setFormData({...formData, subjects: [...formData.subjects, { name: subjectName, lecturesPerWeek }]});
        setSubjectName('');
        setLecturesPerWeek(4);
      }
    };

    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h2 className="text-4xl font-bold text-gray-800 mb-8 text-center">Subject Configuration</h2>
          
          <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mb-6 rounded">
            <p className="text-sm text-yellow-800 font-semibold">
              ⚠️ Important: Set lectures per week carefully - this will be respected in the timetable generation!
            </p>
          </div>

          <div className="bg-gradient-to-r from-green-50 to-teal-50 rounded-xl p-6 mb-6">
            <div className="grid grid-cols-3 gap-4 mb-4">
              <input
                type="text"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="Subject Name"
                className="col-span-2 px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-green-500 focus:outline-none"
              />
              <input
                type="number"
                value={lecturesPerWeek}
                onChange={(e) => setLecturesPerWeek(parseInt(e.target.value))}
                placeholder="Lectures/Week"
                min="1"
                max="10"
                className="px-4 py-3 border-2 border-gray-300 rounded-xl focus:border-green-500 focus:outline-none"
              />
            </div>
            <button
              onClick={addSubject}
              className="w-full bg-gradient-to-r from-green-600 to-teal-600 text-white px-6 py-3 rounded-xl font-bold hover:shadow-lg"
            >
              Add Subject
            </button>
          </div>

          <div className="space-y-3">
            {formData.subjects.map((sub, idx) => (
              <div key={idx} className="bg-gradient-to-r from-green-50 to-blue-50 p-5 rounded-xl flex justify-between items-center">
                <div>
                  <span className="font-bold text-lg">{sub.name}</span>
                  <span className="text-gray-600 ml-2">- {sub.lecturesPerWeek} lectures per week</span>
                </div>
                <button
                  onClick={() => setFormData({...formData, subjects: formData.subjects.filter((_, i) => i !== idx)})}
                  className="bg-red-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-600"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const FacultySetupPage = () => {
    const [facultyName, setFacultyName] = useState('');
