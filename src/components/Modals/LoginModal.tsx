import { useNavigate } from 'react-router-dom';
import React, { useEffect } from 'react';
import { useForm, type SubmitHandler } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import css from './Login.module.css';
import { loginSchema } from "../../schemas/authSchemas"; 
import toast from 'react-hot-toast';

// Убрали прямые импорты Firebase, так как теперь всё идет через стор
import { useAuthStore } from "../../store/authStore";

import closeImg from "../../assets/images/close.svg";
import gmailImg from "../../assets/images/icon-gmail.svg";
import facebookImg from "../../assets/images/icon-facebook.svg";

interface LoginProps {
  closeModal: () => void;
}

interface IForm {
  email: string;
  password: string;
}

export const Login: React.FC<LoginProps> = ({ closeModal }) => {
  // Достаем функции авторизации из нашего глобального состояния
  const { loginWithEmail, loginWithSocial, pendingUser, socialBusy,
    finishSocialSignup, cancelSocialSignup } = useAuthStore();
  const navigate = useNavigate();
  const dismiss = React.useCallback(async () => {
    if (socialBusy) return;
    try {
      if (pendingUser) await cancelSocialSignup();
      closeModal();
    } catch {
      toast.error('Could not sign out. Please try again.');
    }
  }, [socialBusy, pendingUser, cancelSocialSignup, closeModal]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        void dismiss();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [dismiss]);

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const button = e.currentTarget;
    const rect = button.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    button.style.setProperty('--x', `${x}px`);
    button.style.setProperty('--y', `${y}px`);
  };

  const { 
    register, 
    handleSubmit, 
    formState: { errors, isSubmitting }
  } = useForm<IForm>({
    mode: "onChange",
    resolver: yupResolver(loginSchema) 
  });

  const onSubmit: SubmitHandler<IForm> = async(data) => {
     if (socialBusy) return;
     try {
        // Вызываем логин из стора. Стор сам авторизует юзера и сходит в базу за его ролью.
        await loginWithEmail(data.email, data.password);
        
        closeModal();
        toast.success(`Вітаємо, ${data.email}! Авторизація успішна.`);
     } catch(error:any) {
       let customErrorMessage = "Сталася невідома помилка. Спробуйте пізніше.";
       switch (error.code) {
         case "auth/user-not-found":
           customErrorMessage = "Користувача з таким email не знайдено.";
           break;
         case "auth/wrong-password":
           customErrorMessage = "Невірний пароль.";
           break;
         case "auth/invalid-credential":
           customErrorMessage = "Невірний email або пароль.";
           break;
         case "auth/network-request-failed":
           customErrorMessage = "Помилка мережі. Перевірте інтернет-з'єднання.";
           break;
         default:
           customErrorMessage = error.message;
       }
       toast.error(customErrorMessage);
     }
  }; 
  
  const completeLogin = () => {
    closeModal();
    navigate('/profile');
    toast.success('Signed in successfully.');
  };

  const signIn = async (provider: 'Google' | 'Facebook') => {
    try {
      if (await loginWithSocial(provider)) completeLogin();
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      const messages: Record<string, string> = {
        'auth/popup-blocked': 'Allow pop-ups for this site and try again.',
        'auth/account-exists-with-different-credential': 'Use the sign-in method you originally used for this email.',
        'auth/network-request-failed': 'Check your internet connection and try again.',
        'auth/unauthorized-domain': 'Sign-in is unavailable on this domain.',
        'auth/operation-not-allowed': 'This sign-in method is unavailable.',
      };
      toast.error(messages[code] || 'Could not sign in. Please try again.');
    }
  };

  const chooseRole = async (role: 'student' | 'teacher') => {
    try {
      await finishSocialSignup(role);
      completeLogin();
    } catch {
      toast.error('Could not save your profile. Please try again.');
    }
  };

  const busy = socialBusy || isSubmitting;
  if (pendingUser) {
    return (
      <div className={css.backdrop} onClick={dismiss}>
        <div className={css.popUp} role="dialog" aria-modal="true" aria-labelledby="role-title"
          onClick={event => event.stopPropagation()}>
          <button type="button" className={css.closeButton} disabled={busy} onClick={dismiss}>
            <img src={closeImg} alt="Cancel sign-up" />
          </button>
          <h2 id="role-title" className={css.loginH2}>Choose your role</h2>
          <p className={css.supportingText}>How would you like to use LearnLingo?</p>
          <div className={css.inputs} aria-busy={busy}>
            <button className={css.roleButton} disabled={busy} onClick={() => chooseRole('student')}>
              Student &middot; Find a teacher
            </button>
            <button className={css.roleButton} disabled={busy} onClick={() => chooseRole('teacher')}>
              Teacher &middot; Teach lessons
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={css.backdrop} onClick={dismiss}>
      <div className={css.popUp} onClick={(e) => e.stopPropagation()}>
        
        <button type="button" className={css.closeButton} onClick={dismiss}>
            <img src={closeImg} alt="Close" />
        </button>

        <h2 className={css.loginH2}>Log In</h2>
        <p className={css.supportingText}>
          Welcome back! Please enter your credentials to access your account and continue your search for a teacher.
        </p>

        <form className={css.inputs} onSubmit={handleSubmit(onSubmit)}>
          <input 
            className={css.inputField}
            type="email" 
            placeholder="Email" 
            {...register('email')} 
          />
          {errors.email && <p className={css.errorText}>{errors.email.message}</p>}

          <input 
            className={css.inputField} 
            type="password"
            placeholder="Password" 
            {...register('password')} 
          />
          {errors.password && <p className={css.errorText}>{errors.password.message}</p>}
          
          <button 
            type="submit" disabled={busy}
            className={css.buttonLogin}
            onMouseMove={handleMouseMove} 
          >
            <span className={css.buttonText}>Log In</span>
          </button>

          <button type="button" className={css.gmailButton} disabled={busy} onClick={() => signIn("Google")}>
              <img src={gmailImg} alt="Google" width={25} height={25} />
          </button>

          <button type="button" className={css.faceButton} disabled={busy} onClick={() => signIn("Facebook")}>
              <img src={facebookImg} alt="Facebook" width={25} height={25} />
          </button>
        </form>
      </div>
    </div>
  );
};