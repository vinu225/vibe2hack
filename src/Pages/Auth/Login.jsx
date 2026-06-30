import React, { useState, useEffect } from 'react';
import { useSignIn } from '@clerk/clerk-react';
import { Link, useNavigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import { FcGoogle } from "react-icons/fc";
import { FaGithub, FaExclamationCircle } from "react-icons/fa";
import { motion } from "framer-motion";
import 'react-toastify/dist/ReactToastify.css';

const Login = () => {
  const { signIn, setActive } = useSignIn();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState(1);
  const [pendingSignIn, setPendingSignIn] = useState(null);
  const [errors, setErrors] = useState({});
  const [isValid, setIsValid] = useState({});

  useEffect(() => {
    if (email === '') {
      setErrors(p => ({ ...p, email: null }));
      setIsValid(p => ({ ...p, email: false }));
    } else if (/\S+@\S+\.\S+/.test(email)) {
      setErrors(p => ({ ...p, email: null }));
      setIsValid(p => ({ ...p, email: true }));
    } else {
      setErrors(p => ({ ...p, email: 'Please enter a valid email' }));
      setIsValid(p => ({ ...p, email: false }));
    }
  }, [email]);

  useEffect(() => {
    if (code && errors.code === 'Verification code is required') {
      setErrors(p => ({ ...p, code: null }));
    }
    if (code) {
      setIsValid(p => ({ ...p, code: true }));
    } else {
      setIsValid(p => ({ ...p, code: false }));
    }
  }, [code, errors.code]);

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setErrors(p => ({ ...p, email: 'Email is required' }));
      setIsValid(p => ({ ...p, email: false }));
      return;
    }
    if (!isValid.email) return;

    try {
      const result = await signIn.create({
        identifier: email,
        strategy: 'email_code'
      });
      setPendingSignIn(result);
      setStep(2);
      toast.info("📩 Verification code sent to your email");
    } catch (err) {
      toast.error(err.errors?.[0]?.message || "Failed to send code");
    }
  };

  const handleCodeSubmit = async (e) => {
    e.preventDefault();
    if (!code) {
      setErrors(p => ({ ...p, code: 'Verification code is required' }));
      setIsValid(p => ({ ...p, code: false }));
      return;
    }
    if (!isValid.code) return;

    try {
      const result = await pendingSignIn.attemptFirstFactor({
        strategy: 'email_code',
        code
      });

      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });
        toast.success("🎉 Login Successful");
        setTimeout(() => navigate('/user/dashboard'), 1000);
      }
    } catch (err) {
      const errorMessage = "Verification code is wrong.";
      toast.error(errorMessage);
      setErrors(p => ({ ...p, code: errorMessage }));
      setIsValid(p => ({ ...p, code: false }));
    }
  };

  const handleOAuthSignIn = async (provider) => {
    try {
      await signIn.authenticateWithRedirect({
        strategy: `oauth_${provider}`,
        redirectUrl: '/user/dashboard',
        redirectUrlComplete: '/user/dashboard'
      });
    } catch (err) {
      toast.error("Failed to initiate social login.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4 font-sans selection:bg-emerald-500 selection:text-white">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-[400px] bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg p-8"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Welcome back
          </h2>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-2 font-medium uppercase tracking-wider">
            Sign in to your CivicLens portal
          </p>
        </div>

        {/* Form Step 1: Email */}
        {step === 1 && (
          <form onSubmit={handleEmailSubmit} className="space-y-5" noValidate>
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                className={`w-full h-12 rounded-xl px-4 bg-slate-50 dark:bg-slate-900 text-slate-950 dark:text-white border outline-none transition duration-200 ${
                  errors.email
                    ? 'border-red-500 focus:border-red-500'
                    : 'border-slate-200 dark:border-slate-800 focus:border-[#00C853] focus:ring-1 focus:ring-[#00C853]'
                }`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {errors.email && (
                <p className="text-red-500 text-xs flex items-center mt-1.5">
                  <FaExclamationCircle className="mr-1" />
                  {errors.email}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full h-12 bg-[#00C853] hover:bg-[#00B24A] text-white rounded-xl font-bold transition shadow-md shadow-emerald-500/10"
            >
              Continue
            </button>
          </form>
        )}

        {/* Form Step 2: Code */}
        {step === 2 && (
          <form onSubmit={handleCodeSubmit} className="space-y-5" noValidate>
            <div>
              <label htmlFor="code" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Verification Code
              </label>
              <input
                id="code"
                type="text"
                placeholder="Enter 6-digit code"
                className={`w-full h-12 rounded-xl px-4 bg-slate-50 dark:bg-slate-900 text-slate-950 dark:text-white border outline-none transition duration-200 ${
                  errors.code
                    ? 'border-red-500 focus:border-red-500'
                    : 'border-slate-200 dark:border-slate-800 focus:border-[#00C853] focus:ring-1 focus:ring-[#00C853]'
                }`}
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              {errors.code && (
                <p className="text-red-500 text-xs flex items-center mt-1.5">
                  <FaExclamationCircle className="mr-1" />
                  {errors.code}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full h-12 bg-[#00C853] hover:bg-[#00B24A] text-white rounded-xl font-bold transition shadow-md shadow-emerald-500/10"
            >
              Verify & Sign In
            </button>
          </form>
        )}

        {/* Divider */}
        <div className="my-6 flex items-center text-xs text-slate-400 uppercase tracking-wider">
          <hr className="flex-grow border-slate-200 dark:border-slate-800" />
          <span className="px-3">or continue with</span>
          <hr className="flex-grow border-slate-200 dark:border-slate-800" />
        </div>

        {/* Social Authentication */}
        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={() => handleOAuthSignIn('google')}
            className="flex items-center justify-center gap-2.5 h-12 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900 transition font-bold text-sm text-slate-700 dark:text-slate-300"
          >
            <FcGoogle size={18} />
            <span>Google</span>
          </button>
          <button
            onClick={() => handleOAuthSignIn('github')}
            className="flex items-center justify-center gap-2.5 h-12 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-900 transition font-bold text-sm text-slate-700 dark:text-slate-300"
          >
            <FaGithub size={18} className="text-slate-950 dark:text-white" />
            <span>GitHub</span>
          </button>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center border-t border-slate-100 dark:border-slate-900 pt-6">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Don't have an account?{' '}
            <Link to="/signup" className="text-[#00C853] hover:text-[#00B24A] font-bold no-underline transition">
              Sign up
            </Link>
          </p>
        </div>
      </motion.div>

      <ToastContainer position="top-right" autoClose={3000} hideProgressBar />
    </div>
  );
};

export default Login;
