import React, { useState } from 'react';
import { useForm, FormProvider } from 'react-hook-form';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../../firebase/getFirestore'; 
import { useAuthStore } from '../../../store/authStore';
import css from './OnboardingWizard.module.css';

export const OnboardingWizard = () => {
  const { user, userData, userRole, updateUserData } = useAuthStore();
  const [step, setStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);

  const methods = useForm({
    mode: 'onBlur',
    defaultValues: {
      nativeLanguage: "",
      country: "",
      age: "",
      gender: "",
      topicsOfInterest: [] as string[],
      learningGoal: "",
      shortBio: "",
      contactMethod: "",
      phone: "",
    },
  });

  const { watch } = methods;
  const selectedGender = watch("gender");
  const selectedTopics = (watch("topicsOfInterest") as string[]) || []; 
  const shortBioText = watch("shortBio") || "";
  const selectedContact = watch("contactMethod");

  const handleNext = () => setStep((prev) => Math.min(prev + 1, 3));
  const handleBack = () => setStep((prev) => Math.max(prev - 1, 1));
  const handleSkip = () => setStep((prev) => Math.min(prev + 1, 3)); 

  // АБСОЛЮТНО ЧИСТОЕ СОХРАНЕНИЕ (БЕЗ WINDOW.CONFIRM)
  const onSubmit = async (data: any) => {
    // Жесткая проверка: сохраняем только на 3 шаге
    if (step !== 3) return; 
    if (!user?.uid) return;
    
    setIsSaving(true);
    try {
      const userDocRef = doc(db, 'users', user.uid);
      const dataToSave = { ...data, hasCompletedOnboarding: true };
      await updateDoc(userDocRef, dataToSave);
      
      updateUserData(dataToSave);
    } catch (error) {
      console.error("Error saving onboarding data:", error);
      alert("Failed to save profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const getHeader = () => {
    if (step === 1) return { title: "Tell us about yourself", sub: "This helps us personalize your learning experience" };
    if (step === 2 && userRole === 'student') return { title: "What do you want to learn?", sub: "Select topics that interest you" };
    if (step === 2 && userRole === 'teacher') return { title: "Tell students about yourself", sub: "A great bio helps students choose the right teacher" };
    if (step === 3) return { title: "How can we reach you?", sub: "Add your preferred contact method (optional)" };
    return { title: "", sub: "" };
  };

  const header = getHeader();

  return (
    <div className={css.overlay}>
      <div className={css.modalCard}>
        
        <div className={css.progressBar}>
          <div className={`${css.progressStep} ${step >= 1 ? css.activeStep : ''}`} />
          <div className={`${css.progressStep} ${step >= 2 ? css.activeStep : ''}`} />
          <div className={`${css.progressStep} ${step >= 3 ? css.activeStep : ''}`} />
        </div>

        <p className={css.stepCounter}>Step {step} of 3</p>
        <h2 className={css.title}>{header.title}</h2>
        <p className={css.subtitle}>{header.sub}</p>
        
        <FormProvider {...methods}>
          <form 
            className={css.formContainer}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
                e.preventDefault(); 
                if (step < 3) {
                  handleNext();
                } else {
                  methods.handleSubmit(onSubmit)();
                }
              }
            }}
          >
            
            <div className={css.stepContent}>
              
              {/* --- ШАГ 1 --- */}
              {step === 1 && (
                <div className={css.fieldsGroup}>
                  <div className={css.inputGroup}>
                    <label className={css.label}>Native Language</label>
                    <input type="text" className={css.input} placeholder="e.g. English" {...methods.register("nativeLanguage")} />
                  </div>
                  
                  <div className={css.inputGroup}>
                    <label className={css.label}>Country</label>
                    <input type="text" className={css.input} placeholder="e.g. United States" {...methods.register("country")} />
                  </div>
                  
                  <div className={css.inputGroup}>
                    <label className={css.label}>Age</label>
                    <input type="number" className={css.input} placeholder="e.g. 25" {...methods.register("age")} />
                  </div>
                  
                  <div className={css.inputGroup}>
                    <label className={css.label}>Gender <span className={css.optional}>(optional)</span></label>
                    <div className={css.pillsContainer}>
                      {['Male', 'Female', 'Other'].map((g) => (
                        <label key={g} className={`${css.pill} ${selectedGender === g ? css.pillActive : ''}`}>
                          <input type="radio" value={g} {...methods.register("gender")} className={css.hiddenRadio} />
                          {g}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* --- ШАГ 2: Студент --- */}
              {step === 2 && userRole === 'student' && (
                <div className={css.fieldsGroup}>
                  <div className={css.inputGroup}>
                    <label className={css.label}>Topics of Interest</label>
                    <div className={css.pillsContainerWrap}>
                      {["Business English", "Travel & Tourism", "Conversation", "Grammar", "IELTS Preparation", "Kids & Teens", "Tech & IT", "Culture"].map((topic) => (
                        <label key={topic} className={`${css.pill} ${selectedTopics.includes(topic) ? css.pillActive : ''}`}>
                          <input type="checkbox" value={topic} {...methods.register("topicsOfInterest")} className={css.hiddenRadio} />
                          {topic}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className={css.inputGroup}>
                    <label className={css.label}>Learning Goal</label>
                    <textarea 
                      className={`${css.input} ${css.textarea}`} 
                      placeholder="I want to improve my conversational skills..."
                      {...methods.register("learningGoal")}
                    />
                  </div>
                </div>
              )}

              {/* --- ШАГ 2: Учитель --- */}
              {step === 2 && userRole === 'teacher' && (
                <div className={css.fieldsGroup}>
                  <div className={css.inputGroup}>
                    <label className={css.label}>Short Bio</label>
                    <textarea 
                      className={`${css.input} ${css.textarea}`} 
                      placeholder="Hi! I am a passionate language teacher..."
                      maxLength={500}
                      {...methods.register("shortBio")}
                    />
                    <div className={css.charCount}>
                      {shortBioText.length} / 500 characters
                    </div>
                  </div>
                </div>
              )}

              {/* --- ШАГ 3: Контакты --- */}
              {step === 3 && (
                <div className={css.fieldsGroup}>
                  <div className={css.inputGroup}>
                    <label className={css.label}>Preferred Contact Method</label>
                    <div className={css.pillsContainerWrap}>
                      {[
                        { label: '📱 Phone', value: 'Phone' },
                        { label: '✈️ Telegram', value: 'Telegram' },
                        { label: '💬 WhatsApp', value: 'WhatsApp' }
                      ].map((method) => (
                        <label key={method.value} className={`${css.pill} ${selectedContact === method.value ? css.pillActive : ''}`}>
                          <input type="radio" value={method.value} {...methods.register("contactMethod")} className={css.hiddenRadio} />
                          {method.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className={css.inputGroup}>
                    <label className={css.label}>Phone Number <span className={css.optional}>(optional)</span></label>
                    <input type="text" className={css.input} placeholder="+1 234 567 8900" {...methods.register("phone")} />
                    <p className={css.hintText}>We'll use this for lesson reminders and important updates</p>
                  </div>
                </div>
              )}
            </div>

            <div className={css.actions}>
              {step > 1 && (
                <button type="button" onClick={handleBack} className={css.backBtn}>
                  Back
                </button>
              )}
              {step === 1 && (
                <button type="button" onClick={handleSkip} className={css.backBtn}>
                  Skip
                </button>
              )}
              
              <button 
                type="button" 
                onClick={(e) => {
                  e.preventDefault(); 
                  if (step < 3) {
                    handleNext();
                  } else {
                    methods.handleSubmit(onSubmit)();
                  }
                }} 
                disabled={isSaving} 
                className={css.nextBtn}
              >
                {step < 3 ? "Next" : (isSaving ? "Finishing..." : "Finish")}
              </button>
            </div>

          </form>
        </FormProvider>
      </div>
    </div>
  );
};