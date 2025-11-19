'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { 
  Book, 
  Users, 
  TrendingUp, 
  Award, 
  ChevronRight, 
  Search, 
  Globe, 
  Zap, 
  Shield,
  Menu, 
  X, 
  Sun, 
  Moon,
  Bell,
  Star,
  Filter,
  User,
  Play,
  Clock,
  BarChart3,
  Briefcase,
  Code,
  Palette,
  Globe2,
  Heart,
  Share2,
  Bookmark,
  MessageCircle,
  ExternalLink,
  Home,
  BookOpen,
  GraduationCap,
  UserCheck,
  Settings,
  LogOut,
  ChevronDown,
  ChevronUp,
  Check,
  AlertCircle,
  Info,
  ThumbsUp,
  Calendar,
  MapPin
} from 'lucide-react';

// Types
interface User {
  id: string;
  email: string;
  fullName: string;
  role: string;
  avatarUrl?: string;
  bio?: string;
}

interface Course {
  id: string;
  title: string;
  description: string;
  coverImageUrl?: string;
  level: string;
  rating: number;
  reviewsCount: number;
  price: number;
  currency: string;
  category: string;
  tags: string[];
  teacher: {
    id: string;
    fullName: string;
    avatarUrl?: string;
  };
  previewVideoUrl?: string;
  isFeatured: boolean;
  isPublished: boolean;
  language: string;
  lessonsCount: number;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'achievement' | 'payment' | 'course';
  isRead: boolean;
  createdAt: string;
  actionUrl?: string;
}

interface LeaderboardEntry {
  id: string;
  user: User;
  rank: number;
  xp: number;
  lessonsCompleted: number;
  achievementsCount: number;
}

// Custom Components
const NotificationBell = ({ count = 0 }: { count?: number }) => (
  <div className="relative">
    <Bell className="w-6 h-6 text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer" />
    {count > 0 && (
      <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
        {count}
      </span>
    )}
  </div>
);

const CourseCard = ({ course }: { course: Course }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div 
      className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1 group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative">
        {course.coverImageUrl ? (
          <img 
            src={course.coverImageUrl} 
            alt={course.title}
            className="w-full h-48 object-cover"
          />
        ) : (
          <div className="h-48 bg-gradient-to-r from-indigo-500 to-purple-600 relative flex items-center justify-center">
            <div className="text-white text-center p-4">
              <Book className="w-12 h-12 mx-auto mb-2" />
              <span className="text-lg font-semibold">{course.title.substring(0, 20)}...</span>
            </div>
          </div>
        )}
        
        {course.previewVideoUrl && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <button className="bg-white rounded-full p-3 hover:bg-gray-200 transition">
              <Play className="w-8 h-8 text-indigo-600" />
            </button>
          </div>
        )}

        <div className="absolute top-4 right-4 flex gap-2">
          <button className="p-2 bg-white/80 dark:bg-gray-900/80 rounded-full hover:bg-white dark:hover:bg-gray-900 transition">
            <Bookmark className="w-4 h-4 text-gray-600 dark:text-gray-300" />
          </button>
          <button className="p-2 bg-white/80 dark:bg-gray-900/80 rounded-full hover:bg-white dark:hover:bg-gray-900 transition">
            <Share2 className="w-4 h-4 text-gray-600 dark:text-gray-300" />
          </button>
        </div>
      </div>

      <div className="p-6">
        <div className="flex justify-between items-start mb-3">
          <span className="text-xs font-semibold text-indigo-600 uppercase bg-indigo-100 dark:bg-indigo-900/30 px-2 py-1 rounded">
            {course.level}
          </span>
          <div className="flex items-center gap-1">
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
            <span className="text-sm font-medium">{course.rating.toFixed(1)}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">({course.reviewsCount})</span>
          </div>
        </div>

        <h3 className="text-lg font-bold mb-2 line-clamp-2 text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
          {course.title}
        </h3>
        
        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-4">
          {course.description}
        </p>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {course.teacher.avatarUrl ? (
              <img 
                src={course.teacher.avatarUrl} 
                alt={course.teacher.fullName}
                className="w-8 h-8 rounded-full"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                <User className="w-4 h-4 text-indigo-600" />
              </div>
            )}
            <span className="text-sm text-gray-600 dark:text-gray-400 truncate">
              {course.teacher.fullName}
            </span>
          </div>
          
          <span className="text-xl font-bold text-gray-900 dark:text-white">
            {course.price === 0 ? 'Бесплатно' : `${course.price} ${course.currency}`}
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
          <div className="flex items-center gap-1">
            <BookOpen className="w-3 h-3" />
            <span>{course.lessonsCount} уроков</span>
          </div>
          <div className="flex items-center gap-1">
            <Globe2 className="w-3 h-3" />
            <span>{course.language}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const LoadingSkeleton = () => (
  <div className="animate-pulse">
    <div className="h-48 bg-gray-300 dark:bg-gray-700 rounded-t-xl"></div>
    <div className="p-6">
      <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-1/4 mb-4"></div>
      <div className="h-5 bg-gray-300 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
      <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-full mb-2"></div>
      <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-2/3 mb-6"></div>
      <div className="flex justify-between">
        <div className="h-8 bg-gray-300 dark:bg-gray-700 rounded w-1/3"></div>
        <div className="h-8 bg-gray-300 dark:bg-gray-700 rounded w-1/4"></div>
      </div>
    </div>
  </div>
);

const NotificationItem = ({ notification }: { notification: Notification }) => (
  <div 
    className={`p-4 border-b border-gray-200 dark:border-gray-700 ${!notification.isRead ? 'bg-indigo-50 dark:bg-indigo-900/20' : ''}`}
  >
    <div className="flex gap-3">
      <div className={`w-3 h-3 rounded-full mt-2 ${ 
        notification.type === 'success' ? 'bg-green-500' : 
        notification.type === 'error' ? 'bg-red-500' : 
        notification.type === 'warning' ? 'bg-yellow-500' : 
        'bg-blue-500'
      }`}></div>
      <div className="flex-1">
        <h4 className="font-semibold text-gray-900 dark:text-white">{notification.title}</h4>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{notification.message}</p>
        <div className="flex justify-between items-center mt-2">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {new Date(notification.createdAt).toLocaleString()}
          </span>
          <button className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline">
            Подробнее
          </button>
        </div>
      </div>
    </div>
  </div>
);

const CategoryFilter = ({ 
  categories, 
  selectedCategory, 
  onSelect 
}: { 
  categories: string[]; 
  selectedCategory: string; 
  onSelect: (category: string) => void; 
}) => {
  const [open, setOpen] = useState(false);
  
  return (
    <div className="relative">
      <button 
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition"
      >
        <Filter className="w-4 h-4" />
        <span>{selectedCategory || 'Все категории'}</span>
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      
      {open && (
        <div className="absolute top-full left-0 mt-2 w-64 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10">
          <div className="p-2">
            <button
              onClick={() => {
                onSelect('');
                setOpen(false);
              }}
              className={`w-full text-left px-3 py-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700 ${!selectedCategory ? 'bg-indigo-100 dark:bg-indigo-900/30' : ''}`}
            >
              Все категории
            </button>
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => {
                  onSelect(category);
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700 ${selectedCategory === category ? 'bg-indigo-100 dark:bg-indigo-900/30' : ''}`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Main Component
interface PageState {
  courses: Course[];
  featuredCourses: Course[];
  loading: boolean;
  isLoggedIn: boolean;
  darkMode: boolean;
  mobileMenuOpen: boolean;
  searchQuery: string;
  selectedCategory: string;
  user: User | null;
  notifications: Notification[];
  unreadNotifications: number;
  leaderboard: LeaderboardEntry[];
  categories: string[];
  subcategories: { [key: string]: string[] };
  showNotifications: boolean;
  activeTab: 'courses' | 'teachers' | 'reviews';
  currentLanguage: 'ru' | 'en' | 'es';
}

export default function Home() {
  const router = useRouter();
  const [state, setState] = React.useState<PageState>({
    courses: [],
    featuredCourses: [],
    loading: true,
    isLoggedIn: false,
    darkMode: false,
    mobileMenuOpen: false,
    searchQuery: '',
    selectedCategory: '',
    user: null,
    notifications: [],
    unreadNotifications: 0,
    leaderboard: [],
    categories: [],
    subcategories: {},
    showNotifications: false,
    activeTab: 'courses',
    currentLanguage: 'ru',
  });

  // Initialize
  useEffect(() => {
    checkAuth();
    loadPreferences();
    loadInitialData();
  }, []);

  // Load preferences
  const loadPreferences = () => {
    const darkMode = localStorage.getItem('darkMode') === 'true';
    const language = (localStorage.getItem('language') || 'ru') as 'ru' | 'en' | 'es';
    setState(prev => ({
      ...prev,
      darkMode,
      currentLanguage: language,
    }));
    
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Check authentication
  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const response = await axios.get(
          `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/auth/me`,
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        setState(prev => ({
          ...prev,
          isLoggedIn: true,
          user: response.data.user
        }));
      } catch (error) {
        localStorage.removeItem('token');
        localStorage.removeItem('refreshToken');
        setState(prev => ({ ...prev, isLoggedIn: false, user: null }));
      }
    } else {
      setState(prev => ({ ...prev, isLoggedIn: false, user: null }));
    }
  };

  // Load initial data
  const loadInitialData = async () => {
    await fetchCourses();
    await fetchFeaturedCourses();
    await fetchNotifications();
    await fetchLeaderboard();
    await fetchCategories();
  };

  // Fetch courses
  const fetchCourses = async () => {
    try {
      const params = new URLSearchParams({
        limit: '12',
      });
      
      if (state.searchQuery) params.append('search', state.searchQuery);
      if (state.selectedCategory) params.append('category', state.selectedCategory);
      
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/courses?${params}`
      );
      
      setState(prev => ({
        ...prev,
        courses: response.data.courses || [],
        loading: false,
      }));
    } catch (error) {
      console.error('Failed to fetch courses:', error);
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  // Fetch featured courses
  const fetchFeaturedCourses = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/courses?isFeatured=true&limit=6`
      );
      
      setState(prev => ({
        ...prev,
        featuredCourses: response.data.courses || [],
      }));
    } catch (error) {
      console.error('Failed to fetch featured courses:', error);
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    if (!state.isLoggedIn) return;
    
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/notifications?limit=10`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      
      const notifications = response.data.notifications || [];
      const unreadCount = notifications.filter(n => !n.isRead).length;
      
      setState(prev => ({
        ...prev,
        notifications,
        unreadNotifications: unreadCount,
      }));
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    }
  };

  // Fetch leaderboard
  const fetchLeaderboard = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/analytics/leaderboard`
      );
      
      setState(prev => ({
        ...prev,
        leaderboard: response.data.leaderboard || [],
      }));
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
    }
  };

  // Fetch categories
  const fetchCategories = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/categories`
      );
      
      setState(prev => ({
        ...prev,
        categories: response.data.categories || [],
        subcategories: response.data.subcategories || {},
      }));
    } catch (error) {
      console.error('Failed to fetch categories:', error);
      // Default categories
      setState(prev => ({
        ...prev,
        categories: ['Программирование', 'Дизайн', 'Маркетинг', 'Бизнес', 'Фотография', 'Музыка'],
        subcategories: {
          'Программирование': ['JavaScript', 'Python', 'React', 'Node.js'],
          'Дизайн': ['UI/UX', 'Графический дизайн', 'Веб-дизайн'],
          'Маркетинг': ['SMM', 'Контекстная реклама', 'Email-маркетинг'],
        }
      }));
    }
  };

  // Toggle dark mode
  const toggleDarkMode = () => {
    const newDarkMode = !state.darkMode;
    setState(prev => ({ ...prev, darkMode: newDarkMode }));
    localStorage.setItem('darkMode', String(newDarkMode));
    
    if (newDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // Toggle notifications panel
  const toggleNotifications = () => {
    setState(prev => ({ ...prev, showNotifications: !prev.showNotifications }));
  };

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    setState(prev => ({ ...prev, isLoggedIn: false, user: null }));
    router.push('/');
  };

  // Handle search
  const handleSearch = useCallback(async (query: string) => {
    setState(prev => ({ ...prev, searchQuery: query, loading: true }));
    await fetchCourses();
  }, [state.selectedCategory]);

  // Handle category filter
  const handleCategoryFilter = useCallback(async (category: string) => {
    setState(prev => ({ ...prev, selectedCategory: category, loading: true }));
    await fetchCourses();
  }, [state.searchQuery]);

  // Handle language change
  const changeLanguage = (lang: 'ru' | 'en' | 'es') => {
    setState(prev => ({ ...prev, currentLanguage: lang }));
    localStorage.setItem('language', lang);
  };

  // Memoized filtered courses
  const filteredCourses = useMemo(() => {
    if (!state.selectedCategory) return state.courses;
    return state.courses.filter(course => 
      course.category.toLowerCase() === state.selectedCategory.toLowerCase()
    );
  }, [state.courses, state.selectedCategory]);

  // Render
  return (
    <div className={`min-h-screen ${state.darkMode ? 'dark' : ''}`}>
      {/* Navigation */}
      <nav className="fixed top-0 w-full bg-white/95 dark:bg-gray-900/95 backdrop-blur-md shadow-md z-50 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/" className="flex items-center gap-2">
            <div className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              📚 EduPro
            </div>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-8">
            <Link 
              href="/courses" 
              className={`text-gray-700 dark:text-gray-300 hover:text-indigo-600 font-medium transition ${state.activeTab === 'courses' ? 'text-indigo-600 dark:text-indigo-400' : ''}`}
            >
              Курсы
            </Link>
            <Link 
              href="/teachers" 
              className={`text-gray-700 dark:text-gray-300 hover:text-indigo-600 font-medium transition ${state.activeTab === 'teachers' ? 'text-indigo-600 dark:text-indigo-400' : ''}`}
            >
              Преподаватели
            </Link>
            <Link 
              href="/reviews" 
              className={`text-gray-700 dark:text-gray-300 hover:text-indigo-600 font-medium transition ${state.activeTab === 'reviews' ? 'text-indigo-600 dark:text-indigo-400' : ''}`}
            >
              Отзывы
            </Link>
            <Link href="/about" className="text-gray-700 dark:text-gray-300 hover:text-indigo-600 font-medium">
              О платформе
            </Link>
            <Link href="/pricing" className="text-gray-700 dark:text-gray-300 hover:text-indigo-600 font-medium">
              Цены
            </Link>
          </div>

          <div className="flex items-center gap-4">
            {/* Language selector */}
            <div className="relative hidden md:block">
              <select 
                value={state.currentLanguage}
                onChange={(e) => changeLanguage(e.target.value as 'ru' | 'en' | 'es')}
                className="bg-transparent border border-gray-300 dark:border-gray-700 rounded-lg py-1 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ru">RU</option>
                <option value="en">EN</option>
                <option value="es">ES</option>
              </select>
            </div>

            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800 transition"
            >
              {state.darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {state.isLoggedIn ? (
              <div className="flex items-center gap-4 relative">
                <button 
                  onClick={toggleNotifications}
                  className="relative p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800 transition"
                >
                  <NotificationBell count={state.unreadNotifications} />
                </button>

                {/* Notifications dropdown */}
                {state.showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50 max-h-96 overflow-y-auto">
                    <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                      <h3 className="font-semibold text-gray-900 dark:text-white">Уведомления</h3>
                      <button 
                        onClick={() => setState(prev => ({ ...prev, showNotifications: false }))}
                        className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    {state.notifications.length > 0 ? (
                      state.notifications.map(notification => (
                        <NotificationItem key={notification.id} notification={notification} />
                      ))
                    ) : (
                      <div className="p-8 text-center text-gray-500">
                        У вас нет новых уведомлений
                      </div>
                    )}
                  </div>
                )}

                {/* User menu */}
                <div className="relative">
                  <button className="flex items-center gap-2">
                    {state.user?.avatarUrl ? (
                      <img 
                        src={state.user.avatarUrl} 
                        alt={state.user.fullName}
                        className="w-10 h-10 rounded-full"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                        <User className="w-5 h-5 text-indigo-600" />
                      </div>
                    )}
                    <span className="hidden md:inline text-gray-700 dark:text-gray-300 font-medium">
                      {state.user?.fullName}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex gap-4">
                <Link href="/auth/login" className="px-4 py-2 text-indigo-600 border-2 border-indigo-600 rounded-lg hover:bg-indigo-50 dark:hover:bg-gray-800 transition">
                  Вход
                </Link>
                <Link href="/auth/register" className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition">
                  Регистрация
                </Link>
              </div>
            )}

            {/* Mobile menu button */}
            <button 
              className="md:hidden p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800"
              onClick={() => setState(prev => ({ ...prev, mobileMenuOpen: !prev.mobileMenuOpen }))}
            >
              {state.mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {state.mobileMenuOpen && (
          <div className="md:hidden bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
            <div className="px-4 py-4 flex flex-col gap-4">
              <Link href="/courses" className="text-gray-700 dark:text-gray-300 hover:text-indigo-600 font-medium">Курсы</Link>
              <Link href="/teachers" className="text-gray-700 dark:text-gray-300 hover:text-indigo-600 font-medium">Преподаватели</Link>
              <Link href="/reviews" className="text-gray-700 dark:text-gray-300 hover:text-indigo-600 font-medium">Отзывы</Link>
              <Link href="/about" className="text-gray-700 dark:text-gray-300 hover:text-indigo-600 font-medium">О платформе</Link>
              <Link href="/pricing" className="text-gray-700 dark:text-gray-300 hover:text-indigo-600 font-medium">Цены</Link>
              
              {state.isLoggedIn ? (
                <>
                  <Link href="/dashboard" className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition">
                    Кабинет
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                  >
                    Выход
                  </button>
                </>
              ) : (
                <div className="flex gap-4">
                  <Link href="/auth/login" className="flex-1 px-4 py-2 text-indigo-600 border-2 border-indigo-600 rounded-lg hover:bg-indigo-50 dark:hover:bg-gray-800 transition text-center">
                    Вход
                  </Link>
                  <Link href="/auth/register" className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-center">
                    Регистрация
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <div className="pt-32 pb-20 px-4 bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-indigo-900">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-5xl md:text-7xl font-bold text-gray-900 dark:text-white mb-6 leading-tight">
            Учись у лучших <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">преподавателей</span>
          </h1>

          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
            Онлайн-платформа с интерактивными курсами, AI-помощником, квизами и сертификатами. Начни обучение прямо сейчас!
          </p>

          {/* Search Bar */}
          <div className="mb-12 max-w-2xl mx-auto">
            <div className="relative">
              <Search className="absolute left-4 top-3 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Поиск курсов..."
                className="w-full pl-12 pr-4 py-3 rounded-lg border-2 border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:border-indigo-600 focus:outline-none"
                onChange={(e) => handleSearch(e.target.value)}
                value={state.searchQuery}
              />
            </div>
          </div>

          {/* Category filter */}
          <div className="mb-8 max-w-2xl mx-auto">
            <CategoryFilter 
              categories={state.categories} 
              selectedCategory={state.selectedCategory} 
              onSelect={handleCategoryFilter}
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {state.isLoggedIn ? (
              <Link href="/courses" className="px-8 py-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-semibold flex items-center gap-2 text-lg">
                Начать обучение <ChevronRight className="w-5 h-5" />
              </Link>
            ) : (
              <>
                <Link href="/auth/register" className="px-8 py-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-semibold flex items-center gap-2 text-lg">
                  Бесплатная регистрация <ChevronRight className="w-5 h-5" />
                </Link>
                <Link href="/courses" className="px-8 py-4 border-2 border-indigo-600 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-50 dark:hover:bg-gray-800 transition font-semibold">
                  Посмотреть курсы
                </Link>
              </>
            )}
          </div>

          {/* Stats */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
            <div className="text-center p-4 bg-white/30 dark:bg-gray-800/30 backdrop-blur-sm rounded-xl">
              <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">1000+</div>
              <div className="text-gray-600 dark:text-gray-400 mt-2">Курсов</div>
            </div>
            <div className="text-center p-4 bg-white/30 dark:bg-gray-800/30 backdrop-blur-sm rounded-xl">
              <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">50K+</div>
              <div className="text-gray-600 dark:text-gray-400 mt-2">Студентов</div>
            </div>
            <div className="text-center p-4 bg-white/30 dark:bg-gray-800/30 backdrop-blur-sm rounded-xl">
              <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">500+</div>
              <div className="text-gray-600 dark:text-gray-400 mt-2">Учителей</div>
            </div>
            <div className="text-center p-4 bg-white/30 dark:bg-gray-800/30 backdrop-blur-sm rounded-xl">
              <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">98%</div>
              <div className="text-gray-600 dark:text-gray-400 mt-2">Удовлетворенности</div>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-20 px-4 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold text-center mb-16 text-gray-900 dark:text-white">Почему EduPro?</h2>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              { 
                icon: <Book className="w-8 h-8" />, 
                title: '1000+ Курсов', 
                desc: 'От начинающих до продвинутых',
                color: 'text-indigo-600 dark:text-indigo-400'
              },
              { 
                icon: <Users className="w-8 h-8" />, 
                title: 'Сообщество', 
                desc: 'Обучайтесь в группах',
                color: 'text-purple-600 dark:text-purple-400'
              },
              { 
                icon: <Zap className="w-8 h-8" />, 
                title: 'AI Помощник', 
                desc: 'LLaMA и GPT-4 интеграция',
                color: 'text-yellow-600 dark:text-yellow-400'
              },
              { 
                icon: <Award className="w-8 h-8" />, 
                title: 'Сертификаты', 
                desc: 'Признанные сертификаты',
                color: 'text-green-600 dark:text-green-400'
              },
            ].map((feature, i) => (
              <div
                key={i}
                className="p-6 rounded-xl bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 border border-gray-200 dark:border-gray-700 hover:shadow-lg transition-all duration-300"
              >
                <div className={`mb-4 ${feature.color}`}>{feature.icon}</div>
                <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">{feature.title}</h3>
                <p className="text-gray-600 dark:text-gray-400">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Featured Courses */}
      <div className="py-20 px-4 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4 md:mb-0">Популярные курсы</h2>
            <div className="flex gap-4">
              <button 
                onClick={() => setState(prev => ({ ...prev, activeTab: 'courses' }))}
                className={`px-4 py-2 rounded-lg transition ${state.activeTab === 'courses' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300'}`}
              >
                Курсы
              </button>
              <button 
                onClick={() => setState(prev => ({ ...prev, activeTab: 'teachers' }))}
                className={`px-4 py-2 rounded-lg transition ${state.activeTab === 'teachers' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300'}`}
              >
                Преподаватели
              </button>
              <button 
                onClick={() => setState(prev => ({ ...prev, activeTab: 'reviews' }))}
                className={`px-4 py-2 rounded-lg transition ${state.activeTab === 'reviews' ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300'}`}
              >
                Отзывы
              </button>
            </div>
          </div>

          {state.loading ? (
            <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-8">
              {[...Array(8)].map((_, i) => (
                <LoadingSkeleton key={i} />
              ))}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
              {state.activeTab === 'courses' && filteredCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
              
              {state.activeTab === 'teachers' && (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                  {state.courses.filter(c => c.teacher).map(course => (
                    <div 
                      key={course.teacher.id} 
                      className="bg-white dark:bg-gray-800 rounded-lg overflow-hidden shadow-md hover:shadow-xl transition cursor-pointer p-6"
                    >
                      <div className="flex flex-col items-center text-center">
                        {course.teacher.avatarUrl ? (
                          <img 
                            src={course.teacher.avatarUrl} 
                            alt={course.teacher.fullName}
                            className="w-24 h-24 rounded-full mb-4"
                          />
                        ) : (
                          <div className="w-24 h-24 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center mb-4">
                            <User className="w-12 h-12 text-indigo-600" />
                          </div>
                        )}
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{course.teacher.fullName}</h3>
                        <p className="text-gray-600 dark:text-gray-400 text-sm">{course.title}</p>
                        <div className="mt-4 flex items-center gap-1">
                          <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                          <span className="text-sm">{course.rating.toFixed(1)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {state.activeTab === 'reviews' && (
                <div className="grid gap-6">
                  {state.courses.filter(c => c.reviewsCount > 0).slice(0, 8).map(course => (
                    <div 
                      key={`review-${course.id}`} 
                      className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6"
                    >
                      <div className="flex items-start gap-4">
                        <div>
                          <h4 className="font-bold text-gray-900 dark:text-white">{course.title}</h4>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                              <User className="w-4 h-4 text-indigo-600" />
                            </div>
                            <div>
                              <p className="text-sm text-gray-600 dark:text-gray-400">Анонимный студент</p>
                              <div className="flex items-center gap-1">
                                <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                <span className="text-sm">{course.rating.toFixed(1)}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                      <p className="mt-4 text-gray-600 dark:text-gray-400 line-clamp-2">
                        "Отличный курс! Все объяснили доступно и понятно. Особенно понравились практические задания."
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Leaderboard Section */}
      <div className="py-20 px-4 bg-white dark:bg-gray-900">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12 text-gray-900 dark:text-white">Таблица лидеров</h2>
          
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
            <div className="grid grid-cols-12 gap-4 p-4 bg-gray-100 dark:bg-gray-700 font-semibold text-gray-900 dark:text-white">
              <div className="col-span-1">#</div>
              <div className="col-span-5">Студент</div>
              <div className="col-span-2">XP</div>
              <div className="col-span-2">Уроков</div>
              <div className="col-span-2">Достижения</div>
            </div>
            
            {state.leaderboard.slice(0, 5).map((entry, index) => (
              <div 
                key={entry.id} 
                className={`grid grid-cols-12 gap-4 p-4 border-b border-gray-200 dark:border-gray-700 ${index < 3 ? 'bg-gradient-to-r from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20' : ''}`}
              >
                <div className="col-span-1 font-bold">
                  {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : index + 1}
                </div>
                <div className="col-span-5 flex items-center gap-3">
                  {entry.user.avatarUrl ? (
                    <img 
                      src={entry.user.avatarUrl} 
                      alt={entry.user.fullName}
                      className="w-10 h-10 rounded-full"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                      <User className="w-5 h-5 text-indigo-600" />
                    </div>
                  )}
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white">{entry.user.fullName}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">#{entry.user.id.substring(0, 6)}</div>
                  </div>
                </div>
                <div className="col-span-2 font-bold text-indigo-600 dark:text-indigo-400">{entry.xp}</div>
                <div className="col-span-2">{entry.lessonsCompleted}</div>
                <div className="col-span-2 flex items-center">
                  <Award className="w-4 h-4 text-yellow-500 mr-1" />
                  {entry.achievementsCount}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-20 px-4 bg-gradient-to-r from-indigo-600 to-purple-600">
        <div className="max-w-2xl mx-auto text-center text-white">
          <h2 className="text-4xl font-bold mb-6">Готов начать?</h2>
          <p className="text-lg mb-8 opacity-90">Присоединяйся к тысячам студентов, обучающихся на EduPro</p>

          {!state.isLoggedIn && (
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/auth/register" className="px-8 py-4 bg-white text-indigo-600 rounded-lg hover:bg-gray-100 transition font-bold text-lg">
                Создать аккаунт →
              </Link>
              <Link href="/courses" className="px-8 py-4 border-2 border-white text-white rounded-lg hover:bg-white/10 transition font-bold text-lg">
                Изучить курсы
              </Link>
            </div>
          )}

          {state.isLoggedIn && (
            <Link href="/dashboard" className="px-8 py-4 bg-white text-indigo-600 rounded-lg hover:bg-gray-100 transition font-bold text-lg">
              Перейти в кабинет
            </Link>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-16 px-4">
        <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-8 mb-12">
          <div>
            <h4 className="font-bold mb-4 text-lg flex items-center gap-2">
              <Book className="w-5 h-5" />
              EduPro
            </h4>
            <p className="text-gray-400">Платформа онлайн обучения нового поколения</p>
            <div className="flex gap-4 mt-4">
              <a href="#" className="text-gray-400 hover:text-white transition">
                <Globe className="w-5 h-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition">
                <MessageCircle className="w-5 h-5" />
              </a>
              <a href="#" className="text-gray-400 hover:text-white transition">
                <Share2 className="w-5 h-5" />
              </a>
            </div>
          </div>
          
          <div>
            <h4 className="font-bold mb-4 text-lg">Компания</h4>
            <ul className="text-gray-400 space-y-2">
              <li><Link href="/about" className="hover:text-white transition flex items-center gap-2"><Info className="w-4 h-4" /> О нас</Link></li>
              <li><Link href="/blog" className="hover:text-white transition flex items-center gap-2"><BookOpen className="w-4 h-4" /> Блог</Link></li>
              <li><Link href="/contact" className="hover:text-white transition flex items-center gap-2"><MessageCircle className="w-4 h-4" /> Контакты</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-bold mb-4 text-lg">Помощь</h4>
            <ul className="text-gray-400 space-y-2">
              <li><Link href="/faq" className="hover:text-white transition flex items-center gap-2"><HelpCircle className="w-4 h-4" /> FAQ</Link></li>
              <li><Link href="/support" className="hover:text-white transition flex items-center gap-2"><MessageCircle className="w-4 h-4" /> Поддержка</Link></li>
              <li><Link href="/docs" className="hover:text-white transition flex items-center gap-2"><BookOpen className="w-4 h-4" /> Документация</Link></li>
            </ul>
          </div>
          
          <div>
            <h4 className="font-bold mb-4 text-lg">Правовые</h4>
            <ul className="text-gray-400 space-y-2">
              <li><Link href="/terms" className="hover:text-white transition flex items-center gap-2"><FileText className="w-4 h-4" /> Условия</Link></li>
              <li><Link href="/privacy" className="hover:text-white transition flex items-center gap-2"><Shield className="w-4 h-4" /> Приватность</Link></li>
              <li><Link href="/cookies" className="hover:text-white transition flex items-center gap-2"><Cookie className="w-4 h-4" /> Куки</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 pt-8 text-center text-gray-400 flex flex-col md:flex-row justify-between items-center">
          <p>&copy; 2025 EduPro. Все права защищены.</p>
          <div className="flex gap-6 mt-4 md:mt-0">
            <Link href="/terms" className="hover:text-white transition">Условия использования</Link>
            <Link href="/privacy" className="hover:text-white transition">Политика конфиденциальности</Link>
            <Link href="/cookies" className="hover:text-white transition">Файлы cookie</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}