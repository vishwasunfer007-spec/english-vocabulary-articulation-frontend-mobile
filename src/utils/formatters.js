export const extractErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.errors?.length) {
    return error.response.data.errors.map((item) => item.message).join('\n');
  }
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
};

export const capitalize = (value = '') =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : '';

export const formatGoalLabel = (goal) => {
  const labels = {
    everyday: 'Everyday English',
    interviews: 'Job Interviews',
    workplace: 'Workplace Communication',
    exams: 'Exam Preparation',
    fluency: 'General Fluency',
  };
  return labels[goal] || capitalize(goal);
};

export const formatUserGroupLabel = (group) => {
  const labels = {
    student: 'Student',
    job_seeker: 'Job Seeker',
    working_professional: 'Working Professional',
    general: 'English Learner',
  };
  return labels[group] || 'Learner';
};

export const getDeviceTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
};
