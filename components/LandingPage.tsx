import React, { useState } from 'react';
import { useAuth } from '../src/hooks/useAuth';
import {
  Sparkles,
  Target,
  Calendar,
  TrendingUp,
  Users,
  Zap,
  CheckCircle2,
  ArrowRight,
  Play,
  X,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Loader2
} from 'lucide-react';
import { colors } from '../src/styles/colors';

interface LandingPageProps {
  onGetStarted?: () => void;
}

type AuthMode = 'signin' | 'signup' | 'reset';

export function LandingPage({ onGetStarted }: LandingPageProps) {
  const { signIn, signUp, resetPassword, loading, error } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('signup');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    confirmPassword: ''
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
    setAuthError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    try {
      if (authMode === 'signup') {
        if (formData.password !== formData.confirmPassword) {
          setAuthError('Passwords do not match');
          return;
        }
        if (formData.password.length < 6) {
          setAuthError('Password must be at least 6 characters');
          return;
        }
        const result = await signUp(formData.email, formData.password, formData.fullName);
        if (!result.success) {
          setAuthError(result.error || 'Sign up failed. Please try again.');
          return;
        }
        // When email confirmation is disabled in Supabase, the user is
        // immediately confirmed and has a session — redirect directly to app.
        // When confirmation is required, confirmed_at is null — show the email prompt.
        if (result.user?.confirmed_at || result.user?.email_confirmed_at) {
          if (onGetStarted) onGetStarted();
        } else {
          setAuthSuccess('Account created! Check your email to confirm your account.');
        }
      } else if (authMode === 'signin') {
        const result = await signIn(formData.email, formData.password);
        if (!result.success) {
          setAuthError(result.error || 'Invalid email or password. Please try again.');
          return;
        }
        if (onGetStarted) onGetStarted();
      } else if (authMode === 'reset') {
        const result = await resetPassword(formData.email);
        if (!result.success) {
          setAuthError(result.error || 'Failed to send reset email. Please try again.');
          return;
        }
        setAuthSuccess('Password reset email sent! Check your inbox.');
      }
    } catch (err: any) {
      setAuthError(err.message || 'An error occurred. Please try again.');
    }
  };

  const openAuthModal = (mode: AuthMode) => {
    setAuthMode(mode);
    setShowAuthModal(true);
    setAuthError(null);
    setAuthSuccess(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-8 h-8 text-indigo-600" />
              <span className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Strategic AI
              </span>
            </div>
            <div className="hidden md:flex items-center space-x-8">
              <a href="#features" className="text-gray-700 hover:text-indigo-600 transition">Features</a>
              <a href="#how-it-works" className="text-gray-700 hover:text-indigo-600 transition">How It Works</a>
              <a href="#pricing" className="text-gray-700 hover:text-indigo-600 transition">Pricing</a>
              <a
                href="/visual-generator"
                className="flex items-center gap-1.5 text-sm font-bold text-violet-700 hover:text-violet-900 transition border border-violet-200 rounded-lg px-3 py-1.5 bg-violet-50 hover:bg-violet-100"
              >
                <Zap className="w-3.5 h-3.5" />
                Visual Generator
              </a>
              <button
                onClick={() => openAuthModal('signin')}
                className="text-gray-700 hover:text-indigo-600 transition"
              >
                Sign In
              </button>
              <button
                onClick={() => openAuthModal('signup')}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
              >
                Get Started
              </button>
            </div>
            <div className="md:hidden">
              <button
                onClick={() => openAuthModal('signup')}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm"
              >
                Get Started
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Column - Text */}
            <div>
              <div className="inline-flex items-center space-x-2 bg-indigo-100 text-indigo-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
                <Sparkles className="w-4 h-4" />
                <span>AI-Powered Marketing Intelligence</span>
              </div>

              <h1 className="text-5xl lg:text-6xl font-bold text-gray-900 leading-tight mb-6">
                Transform Your Product Into a{' '}
                <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Marketing Masterpiece
                </span>
              </h1>

              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                From product description to complete marketing strategy in minutes.
                Get market research, positioning, messaging, and 30 days of ready-to-publish content.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <button
                  onClick={() => openAuthModal('signup')}
                  className="group px-8 py-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition flex items-center justify-center space-x-2 shadow-lg hover:shadow-xl"
                >
                  <span className="font-semibold">Start Free Trial</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition" />
                </button>
                <button
                  className="px-8 py-4 bg-white text-indigo-600 border-2 border-indigo-600 rounded-lg hover:bg-indigo-50 transition flex items-center justify-center space-x-2"
                >
                  <Play className="w-5 h-5" />
                  <span className="font-semibold">Watch Demo</span>
                </button>
              </div>
              {/* Visual Generator CTA */}
              <div className="mb-12">
                <a
                  href="/visual-generator"
                  className="group inline-flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl hover:from-violet-700 hover:to-indigo-700 transition shadow-lg hover:shadow-violet-500/30 font-semibold text-sm"
                >
                  <Zap className="w-4 h-4" />
                  Try Visual Marketing Generator — free, no login
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                </a>
                <p className="text-xs text-gray-500 mt-2 ml-1">6-step agency pipeline: copy + image prompts + visual system. Instant output.</p>
              </div>

              <div className="flex items-center space-x-8 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <span>No credit card required</span>
                </div>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-5 h-5 text-green-500" />
                  <span>14-day free trial</span>
                </div>
              </div>
            </div>

            {/* Right Column - Visual */}
            <div className="relative">
              <div className="bg-white rounded-2xl shadow-2xl p-8 border border-gray-200">
                <div className="space-y-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
                      <Target className="w-6 h-6 text-indigo-600" />
                    </div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-gray-100 rounded w-1/2"></div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                      <Users className="w-6 h-6 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded w-2/3 mb-2"></div>
                      <div className="h-3 bg-gray-100 rounded w-1/3"></div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                      <Calendar className="w-6 h-6 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded w-4/5 mb-2"></div>
                      <div className="h-3 bg-gray-100 rounded w-2/3"></div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Campaign Progress</span>
                    <span className="text-sm font-bold text-indigo-600">87%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-gradient-to-r from-indigo-600 to-purple-600 h-2 rounded-full" style={{ width: '87%' }}></div>
                  </div>
                </div>
              </div>

              {/* Floating badges */}
              <div className="absolute -top-6 -right-6 bg-white rounded-xl shadow-lg p-4 border border-gray-200">
                <div className="flex items-center space-x-2">
                  <Zap className="w-5 h-5 text-yellow-500" />
                  <div>
                    <div className="text-xs text-gray-500">Generation Time</div>
                    <div className="text-lg font-bold text-gray-900">4 min</div>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-6 -left-6 bg-white rounded-xl shadow-lg p-4 border border-gray-200">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  <div>
                    <div className="text-xs text-gray-500">Success Rate</div>
                    <div className="text-lg font-bold text-gray-900">95%</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Everything You Need to Dominate Your Market
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              18 specialized AI agents work together to create your complete marketing strategy
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Target,
                title: 'Market Intelligence',
                description: 'Deep analysis of your industry, competitors, and market opportunities',
                color: 'indigo'
              },
              {
                icon: Users,
                title: 'Audience Discovery',
                description: 'Detailed personas, pain points, and motivations of your ideal customers',
                color: 'purple'
              },
              {
                icon: Sparkles,
                title: 'Strategic Positioning',
                description: 'Unique positioning that differentiates you from competitors',
                color: 'pink'
              },
              {
                icon: Calendar,
                title: '30-Day Content Calendar',
                description: 'Ready-to-publish social media content with images and captions',
                color: 'blue'
              },
              {
                icon: TrendingUp,
                title: 'Performance Tracking',
                description: 'KPIs, metrics, and analytics to measure your success',
                color: 'green'
              },
              {
                icon: Zap,
                title: 'Multi-Channel Strategy',
                description: 'Content for social, email, blog, ads, and more',
                color: 'yellow'
              }
            ].map((feature, index) => (
              <div key={index} className="group p-6 rounded-xl border border-gray-200 hover:border-indigo-200 hover:shadow-lg transition">
                <div className={`w-12 h-12 bg-${feature.color}-100 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition`}>
                  <feature.icon className={`w-6 h-6 text-${feature.color}-600`} />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-gradient-to-br from-indigo-50 via-white to-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              From Idea to Market-Ready in 4 Simple Steps
            </h2>
            <p className="text-xl text-gray-600">
              Our AI does the heavy lifting while you focus on building your business
            </p>
          </div>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              {
                step: '01',
                title: 'Describe Your Product',
                description: 'Tell us about your product, target market, and goals'
              },
              {
                step: '02',
                title: 'AI Analyzes',
                description: '18 specialized agents research your market and competitors'
              },
              {
                step: '03',
                title: 'Review Strategy',
                description: 'Get comprehensive positioning, messaging, and content plan'
              },
              {
                step: '04',
                title: 'Launch & Grow',
                description: 'Publish content, track results, and optimize'
              }
            ].map((step, index) => (
              <div key={index} className="relative">
                <div className="text-center">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full text-2xl font-bold mb-4">
                    {step.step}
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{step.title}</h3>
                  <p className="text-gray-600">{step.description}</p>
                </div>
                {index < 3 && (
                  <div className="hidden md:block absolute top-8 left-full w-full h-0.5 bg-gradient-to-r from-indigo-300 to-purple-300" style={{ width: 'calc(100% - 4rem)' }}></div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Simple, Transparent Pricing
            </h2>
            <p className="text-xl text-gray-600">
              Start free, scale as you grow
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              {
                name: 'FREE',
                price: '$0',
                period: 'forever',
                features: [
                  '1 campaign',
                  'Text content only',
                  'Manual download',
                  'Basic support'
                ],
                cta: 'Get Started',
                highlighted: false
              },
              {
                name: 'STARTER',
                price: '$29',
                period: 'per month',
                features: [
                  '3 campaigns',
                  'Images included',
                  '30 days content',
                  'All features',
                  'Priority support'
                ],
                cta: 'Start Free Trial',
                highlighted: true
              },
              {
                name: 'PRO',
                price: '$79',
                period: 'per month',
                features: [
                  '10 campaigns',
                  'Auto-posting',
                  'Instagram + LinkedIn',
                  'Team collaboration',
                  'Advanced analytics'
                ],
                cta: 'Start Free Trial',
                highlighted: false
              }
            ].map((plan, index) => (
              <div
                key={index}
                className={`relative rounded-2xl p-8 ${
                  plan.highlighted
                    ? 'bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-2xl scale-105'
                    : 'bg-white border-2 border-gray-200'
                }`}
              >
                {plan.highlighted && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-yellow-400 text-gray-900 px-4 py-1 rounded-full text-sm font-bold">
                    MOST POPULAR
                  </div>
                )}

                <div className="text-center mb-6">
                  <h3 className={`text-2xl font-bold mb-2 ${plan.highlighted ? 'text-white' : 'text-gray-900'}`}>
                    {plan.name}
                  </h3>
                  <div className="flex items-baseline justify-center mb-2">
                    <span className={`text-5xl font-bold ${plan.highlighted ? 'text-white' : 'text-gray-900'}`}>
                      {plan.price}
                    </span>
                    <span className={`ml-2 ${plan.highlighted ? 'text-indigo-100' : 'text-gray-500'}`}>
                      /{plan.period}
                    </span>
                  </div>
                </div>

                <ul className="space-y-4 mb-8">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-center space-x-3">
                      <CheckCircle2 className={`w-5 h-5 ${plan.highlighted ? 'text-green-300' : 'text-green-500'}`} />
                      <span className={plan.highlighted ? 'text-indigo-50' : 'text-gray-700'}>{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => openAuthModal('signup')}
                  className={`w-full py-3 px-6 rounded-lg font-semibold transition ${
                    plan.highlighted
                      ? 'bg-white text-indigo-600 hover:bg-gray-100'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  {plan.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-indigo-600 to-purple-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Ready to Transform Your Marketing?
          </h2>
          <p className="text-xl text-indigo-100 mb-8">
            Join thousands of businesses using AI to dominate their markets
          </p>
          <button
            onClick={() => openAuthModal('signup')}
            className="px-8 py-4 bg-white text-indigo-600 rounded-lg hover:bg-gray-100 transition font-semibold text-lg shadow-xl"
          >
            Start Your Free Trial
          </button>
          <p className="mt-4 text-indigo-200 text-sm">
            No credit card required • 14-day free trial • Cancel anytime
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Sparkles className="w-6 h-6 text-indigo-400" />
                <span className="text-xl font-bold text-white">Strategic AI</span>
              </div>
              <p className="text-sm">
                AI-powered marketing intelligence for modern businesses
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#features" className="hover:text-white transition">Features</a></li>
                <li><a href="#pricing" className="hover:text-white transition">Pricing</a></li>
                <li><a href="#" className="hover:text-white transition">Changelog</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition">About</a></li>
                <li><a href="#" className="hover:text-white transition">Blog</a></li>
                <li><a href="#" className="hover:text-white transition">Careers</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition">Privacy</a></li>
                <li><a href="#" className="hover:text-white transition">Terms</a></li>
                <li><a href="#" className="hover:text-white transition">Security</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm">
            <p>&copy; 2026 Strategic AI. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 relative">
            <button
              onClick={() => setShowAuthModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="text-center mb-8">
              <div className="flex items-center justify-center space-x-2 mb-4">
                <Sparkles className="w-8 h-8 text-indigo-600" />
                <span className="text-2xl font-bold text-gray-900">Strategic AI</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-900">
                {authMode === 'signup' && 'Create Your Account'}
                {authMode === 'signin' && 'Welcome Back'}
                {authMode === 'reset' && 'Reset Password'}
              </h2>
              <p className="text-gray-600 mt-2">
                {authMode === 'signup' && 'Start your 14-day free trial'}
                {authMode === 'signin' && 'Sign in to continue'}
                {authMode === 'reset' && 'Enter your email to reset password'}
              </p>
            </div>

            {authError && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                {authError}
              </div>
            )}

            {authSuccess && (
              <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
                {authSuccess}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {authMode === 'signup' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="John Doe"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              {authMode !== 'reset' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              )}

              {authMode === 'signup' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      placeholder="••••••••"
                      required
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Loading...</span>
                  </>
                ) : (
                  <span>
                    {authMode === 'signup' && 'Create Account'}
                    {authMode === 'signin' && 'Sign In'}
                    {authMode === 'reset' && 'Send Reset Email'}
                  </span>
                )}
              </button>
            </form>

            <div className="mt-6 text-center text-sm">
              {authMode === 'signup' && (
                <p className="text-gray-600">
                  Already have an account?{' '}
                  <button
                    onClick={() => setAuthMode('signin')}
                    className="text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    Sign In
                  </button>
                </p>
              )}
              {authMode === 'signin' && (
                <>
                  <p className="text-gray-600 mb-2">
                    Don't have an account?{' '}
                    <button
                      onClick={() => setAuthMode('signup')}
                      className="text-indigo-600 hover:text-indigo-700 font-medium"
                    >
                      Sign Up
                    </button>
                  </p>
                  <button
                    onClick={() => setAuthMode('reset')}
                    className="text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    Forgot Password?
                  </button>
                </>
              )}
              {authMode === 'reset' && (
                <p className="text-gray-600">
                  Remember your password?{' '}
                  <button
                    onClick={() => setAuthMode('signin')}
                    className="text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    Sign In
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
