import { useState, useEffect, useMemo } from "react";
import { useForm, FormProvider } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase/getFirestore";
import { useAuthStore } from "../../store/authStore";
import {
  teacherProfileSchema,
  studentProfileSchema,
} from "../../schemas/profileSchemas";
import { PersonalInfoFields } from "./PersonalInfoFields/PersonalInfoFields";
import { TeachingPreferencesFields } from "./TeachingPreferencesFields/TeachingPreferencesFields";
import { LearningPreferencesFields } from "./LearningPreferencesFields/LearningPreferencesFields";
import css from "./SettingsTab.module.css";

const DEFAULT_AVAILABILITY = {
  monday: [],
  tuesday: [],
  wednesday: [],
  thursday: [],
  friday: [],
  saturday: [],
  sunday: [],
};

const CONTACT_METHODS = [
  { label: "📱 Phone", value: "Phone" },
  { label: "✈️ Telegram", value: "Telegram" },
  { label: "💬 WhatsApp", value: "WhatsApp" },
];

export const SettingsTab = () => {
  const { userRole, user, userData, updateUserData } = useAuthStore();
  const [isSaving, setIsSaving] = useState(false);

  const currentSchema =
    userRole === "teacher" ? teacherProfileSchema : studentProfileSchema;

  const formValues = useMemo(() => {
    const defaultFullName = userData?.displayName || user?.displayName || "";
    const nameParts = defaultFullName.trim().split(" ");
    const fallbackFirstName = nameParts[0] || "";
    const fallbackLastName = nameParts.slice(1).join(" ") || "";

    return {
      firstName: userData?.firstName || fallbackFirstName,
      lastName: userData?.lastName || fallbackLastName,
      email: userData?.email || user?.email || "",
      phone: userData?.phone || "",
      language: userData?.language || "",
      specializationLevel: userData?.specializationLevel || "",
      currentLevel: userData?.currentLevel || "",
      mainGoal: userData?.mainGoal || "",
      topicsOfInterest: Array.isArray(userData?.topicsOfInterest)
        ? userData.topicsOfInterest
        : [],
      learningGoal: userData?.learningGoal || "",
      hourlyRate: userData?.hourlyRate || "",
      age: userData?.age ?? "",
      country: userData?.country || "",
      nativeLanguage: userData?.nativeLanguage || "",
      gender: userData?.gender || "",
      contactMethod: userData?.contactMethod || "",
      availability: userData?.availability || DEFAULT_AVAILABILITY,
      spokenLanguages: userData?.spokenLanguages || [],
      shortBio: userData?.shortBio || "",
    };
  }, [userData, user]);

  const methods = useForm({
    resolver: yupResolver(currentSchema as any),
    mode: "onBlur",
    defaultValues: formValues,
  });

  useEffect(() => {
    methods.reset(formValues);
  }, [formValues, methods]);

  const selectedGender = methods.watch("gender");
  const selectedContact = methods.watch("contactMethod");
  const { errors } = methods.formState;

  const onSubmit = async (data: any) => {
    if (!user?.uid) return;

    setIsSaving(true);
    try {
      const cleanedData = {
        ...data,
        age: data.age === null || data.age === undefined ? "" : data.age,
        country: data.country || "",
        nativeLanguage: data.nativeLanguage || "",
      };

      const userDocRef = doc(db, "users", user.uid);
      await updateDoc(userDocRef, cleanedData);
      updateUserData(cleanedData);
      alert("Profile successfully updated!");
    } catch (error) {
      console.error("Error updating profile:", error);
      alert("Failed to update profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <FormProvider {...methods}>
      <form
        onSubmit={methods.handleSubmit(onSubmit)}
        className={css.formContainer}
      >
        <PersonalInfoFields />

        {userRole === "teacher" ? (
          <TeachingPreferencesFields />
        ) : (
          <LearningPreferencesFields />
        )}

        <div className={css.extraFieldsContainer}>
          <h2 className={css.sectionTitle}>Additional Information</h2>

          <div className={css.fieldsGrid}>
            <div className={css.fieldGroup}>
              <label className={css.fieldLabel}>Age</label>
              <input
                type="number"
                placeholder="e.g. 25"
                className={css.inputField}
                {...methods.register("age")}
              />
              {errors.age && (
                <span className={css.errorText}>
                  {errors.age.message as string}
                </span>
              )}
            </div>

            <div className={css.fieldGroup}>
              <label className={css.fieldLabel}>Country</label>
              <input
                type="text"
                placeholder="e.g. Ukraine"
                className={css.inputField}
                {...methods.register("country")}
              />
              {errors.country && (
                <span className={css.errorText}>
                  {errors.country.message as string}
                </span>
              )}
            </div>

            <div className={css.fieldGroup}>
              <label className={css.fieldLabel}>Native Language</label>
              <input
                type="text"
                placeholder="e.g. Ukrainian"
                className={css.inputField}
                {...methods.register("nativeLanguage")}
              />
              {errors.nativeLanguage && (
                <span className={css.errorText}>
                  {errors.nativeLanguage.message as string}
                </span>
              )}
            </div>

            <div className={css.fieldGroup}>
              <label className={css.fieldLabel}>Gender</label>
              <div className={css.pillsRow}>
                {["Male", "Female", "Other"].map((g) => (
                  <label
                    key={g}
                    className={`${css.pill} ${
                      selectedGender === g ? css.pillActive : ""
                    }`}
                  >
                    <input
                      type="radio"
                      value={g}
                      {...methods.register("gender")}
                      className={css.hiddenRadio}
                    />
                    {g}
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className={css.fieldGroup}>
            <label className={css.fieldLabel}>Preferred Contact Method</label>
            <div className={css.pillsRow}>
              {CONTACT_METHODS.map((method) => (
                <label
                  key={method.value}
                  className={`${css.pill} ${
                    selectedContact === method.value ? css.pillActive : ""
                  }`}
                >
                  <input
                    type="radio"
                    value={method.value}
                    {...methods.register("contactMethod")}
                    className={css.hiddenRadio}
                  />
                  {method.label}
                </label>
              ))}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className={`${css.saveButton} ${
            isSaving ? css.saveButtonSaving : css.saveButtonActive
          }`}
        >
          {isSaving ? "Saving..." : "Save profile"}
        </button>
      </form>
    </FormProvider>
  );
};