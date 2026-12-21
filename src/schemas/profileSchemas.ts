import * as yup from "yup";

const emptyStringToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

// 1. Базовая схема
export const baseProfileSchema = yup.object({
  firstName: yup
    .string()
    .required("First name is required")
    .min(2, "Name must be at least 2 characters"),
  lastName: yup
    .string()
    .required("Last name is required")
    .min(2, "Last name must be at least 2 characters"),
  email: yup
    .string()
    .required("Email is required")
    .matches(
      /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,4}$/i,
      "Invalid email address"
    ),
  phone: yup
    .string()
    .notRequired()
    .matches(/^\+?[0-9\s]{10,20}$/, {
      message:
        "Invalid phone format. Only digits, spaces, and a leading '+' are allowed.",
      excludeEmptyString: true,
    }),
  age: yup
    .number()
    .transform((value, originalValue) =>
      String(originalValue ?? "").trim() === "" ? null : value
    )
    .nullable()
    .notRequired()
    .integer("Please enter the total number of years")
    .positive("Age must be greater than zero"),
  country: yup
    .string()
    .transform(emptyStringToUndefined)
    .notRequired()
    .min(2, "Country must be at least 2 characters"),
  nativeLanguage: yup
    .string()
    .transform(emptyStringToUndefined)
    .notRequired()
    .min(2, "Native language must be at least 2 characters"),
  gender: yup.string().notRequired(),
  contactMethod: yup.string().notRequired(),
});

// 2. Схема для ученика
export const studentProfileSchema = baseProfileSchema.shape({
  language: yup.string().notRequired(),
  level: yup.string().notRequired(),
  mainGoal: yup.string().notRequired(),
  topicsOfInterest: yup.array().of(yup.string()).default([]),
  learningGoal: yup.string().notRequired(),
});

// 3. Схема для преподавателя
export const teacherProfileSchema = baseProfileSchema.shape({
  language: yup.string().notRequired(),
  teachingTopics: yup.array().of(yup.string()).default([]),
  level: yup.string().notRequired(),
  mainGoal: yup.string().notRequired(),
  hourlyRate: yup
    .number()
    .transform((value, originalValue) =>
      String(originalValue ?? "").trim() === "" ? null : value
    )
    .nullable()
    .notRequired()
    .positive("Rate must be positive")
    .integer("Rate must be an integer"),
  shortBio: yup
    .string()
    .required("Short bio is required")
    .min(100, "Short bio must be at least 100 characters"),
  spokenLanguages: yup.array().of(yup.string()).default([]),
  availability: yup
    .object()
    .shape({
      monday: yup.array().of(yup.string()).default([]),
      tuesday: yup.array().of(yup.string()).default([]),
      wednesday: yup.array().of(yup.string()).default([]),
      thursday: yup.array().of(yup.string()).default([]),
      friday: yup.array().of(yup.string()).default([]),
      saturday: yup.array().of(yup.string()).default([]),
      sunday: yup.array().of(yup.string()).default([]),
    })
    .default(() => ({
      monday: [],
      tuesday: [],
      wednesday: [],
      thursday: [],
      friday: [],
      saturday: [],
      sunday: [],
    })),
});