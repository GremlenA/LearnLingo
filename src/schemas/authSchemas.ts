import * as yup from 'yup';

export const loginSchema = yup.object({
  email: yup
    .string()
    .required('This field is required')
    .matches(
      /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,4}$/i, 
      'Invalid email address'
    ),
  password: yup
    .string()
    .required('This field is required')
    .min(6, 'Password must be at least 6 characters long'), 
});

export const registerSchema = yup.object({
 firstName: yup.string().required("First name is required"),
lastName: yup.string().required("Last name is required"),
  email: yup
    .string()
    .required('Email is required')
    .matches(
      /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,4}$/i,
      'Invalid email address'
    ),
  password: yup
    .string()
    .required('Password is required')
    .min(6, 'Password must be at least 6 characters long'),
});