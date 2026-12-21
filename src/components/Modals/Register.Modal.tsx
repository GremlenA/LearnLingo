import { LANGUAGES, LANGUAGE_LEVELS } from '../../constants/learningOptions';
import React, { useEffect, useState } from 'react';
import { useForm, type SubmitHandler } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import css from './Register.module.css';
import { registerSchema } from "../../schemas/authSchemas";
import { toast } from "react-hot-toast";

import { useAuthStore } from '../../store/authStore';
import closeImg from "../../assets/images/close.svg";

interface RegisterProps {
  closeModal: () => void;
}

interface IForm {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  language?: string;
  level?: string;
  hourlyRate?: number;
}

export const Register: React.FC<RegisterProps> = ({ closeModal }) => {
  const [selectedRole, setSelectedRole] = useState<'student' | 'teacher'>('student');

  const { registerWithEmail } = useAuthStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [closeModal]);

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
    formState: { errors }
  } = useForm<IForm>({
    mode: "onChange",
    defaultValues: { language: LANGUAGES[0], level: LANGUAGE_LEVELS[3] },
    resolver: yupResolver(registerSchema) as any
  });

  const onSubmit: SubmitHandler<IForm> = async (data) => {
    try {
      const fullName = `${data.firstName} ${data.lastName}`.trim();

      const extraData = selectedRole === 'teacher'
        ? {
            firstName: data.firstName,
            lastName: data.lastName,
            language: data.language || LANGUAGES[0],
            level: data.level || LANGUAGE_LEVELS[3],
            hourlyRate: data.hourlyRate || 0
          }
        : {
            firstName: data.firstName,
            lastName: data.lastName,
          };

      await registerWithEmail(data.email, data.password, selectedRole, fullName, extraData);

      closeModal();
      toast.success(`Вітаємо, ${data.firstName}! Реєстрація успішна.`);
    } catch (error: any) {
      let customErrorMessage = "Сталася невідома помилка. Спробуйте пізніше.";

      switch (error.code) {
        case "auth/email-already-in-use":
          customErrorMessage = "Користувач з таким email вже існує!";
          break;
        case "auth/invalid-email":
          customErrorMessage = "Невірний формат email адреси.";
          break;
        case "auth/weak-password":
          customErrorMessage = "Пароль занадто простий. Мінімум 6 символів.";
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

  return (
    <div className={css.backdrop} onClick={closeModal}>
      <div className={css.popUp} onClick={(e) => e.stopPropagation()}>

        <button type="button" className={css.closeButton} onClick={closeModal}>
            <img src={closeImg} alt="Close" />
        </button>

        <h2 className={css.registerH2}>Registration</h2>
        <p className={css.supportingText}>
          Thank you for your interest in our platform! In order to register, we need some information. Please provide us with the following information
        </p>

        <div className={css.roleSelector}>
          <label className={`${css.roleLabel} ${selectedRole === 'student' ? css.activeRole : ''}`}>
            <input
              type="radio"
              name="role"
              value="student"
              className={css.hiddenRadio}
              checked={selectedRole === 'student'}
              onChange={() => setSelectedRole('student')}
            />
            I am a Student
          </label>

          <label className={`${css.roleLabel} ${selectedRole === 'teacher' ? css.activeRole : ''}`}>
            <input
              type="radio"
              name="role"
              value="teacher"
              className={css.hiddenRadio}
              checked={selectedRole === 'teacher'}
              onChange={() => setSelectedRole('teacher')}
            />
            I am a Teacher
          </label>
        </div>

        <form className={css.inputs} onSubmit={handleSubmit(onSubmit)}>

          <div style={{ display: 'flex', gap: '16px', width: '100%' }}>
            <div style={{ flex: 1 }}>
              <input
                className={css.inputField}
                type="text"
                placeholder="First Name"
                {...register('firstName')}
                style={{ width: '100%' }}
              />
              {errors.firstName && <p className={css.errorText}>{errors.firstName.message}</p>}
            </div>

            <div style={{ flex: 1 }}>
              <input
                className={css.inputField}
                type="text"
                placeholder="Last Name"
                {...register('lastName')}
                style={{ width: '100%' }}
              />
              {errors.lastName && <p className={css.errorText}>{errors.lastName.message}</p>}
            </div>
          </div>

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

          <div className={`${css.teacherFieldsWrapper} ${selectedRole === 'teacher' ? css.expanded : ''}`}>
            <div className={css.teacherFieldsInner}>
              <div className={css.teacherFieldsContainer}>
                <h3 className={css.teacherFieldsTitle}>Teacher Details</h3>
                <div className={css.teacherInputsRow}>

                  {/* ВЫПАДАЮЩИЙ СПИСОК: Language */}
                  <select
                    className={`${css.inputField} ${css.halfWidth}`}
                    {...register('language')}
                  >
                    <option value="" disabled>Language</option>
                    {LANGUAGES.map(lang => <option key={lang}>{lang}</option>)}
                  </select>

                  <input
                    className={`${css.inputField} ${css.halfWidth}`}
                    type="number"
                    placeholder="Price/hr ($)"
                    {...register('hourlyRate')}
                  />
                </div>

                {/* ВЫПАДАЮЩИЙ СПИСОК: Level */}
                <select
                  className={css.inputField}
                  {...register('level')}
                >
                  <option value="" disabled>Select Level</option>
                  {LANGUAGE_LEVELS.map(level => <option key={level}>{level}</option>)}
                </select>

              </div>
            </div>
          </div>

          <button
            type="submit"
            className={css.buttonRegister}
            onMouseMove={handleMouseMove}
          >
            <span className={css.buttonText}>Sign Up</span>
          </button>
        </form>
      </div>
    </div>
  );
};