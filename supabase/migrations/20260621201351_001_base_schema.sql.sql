-- Users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Profiles table
CREATE TABLE profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  linkedin_url TEXT,
  github_url TEXT,
  portfolio_url TEXT,
  location TEXT,
  graduation_year INTEGER,
  skills TEXT[],
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Resumes table
CREATE TABLE resumes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  original_name TEXT,
  storage_path TEXT NOT NULL,
  uploaded_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Jobs table
CREATE TABLE jobs (
  id SERIAL PRIMARY KEY,
  external_id TEXT NOT NULL UNIQUE,
  company_name TEXT NOT NULL,
  job_title TEXT NOT NULL,
  location TEXT,
  employment_type TEXT,
  remote_status TEXT,
  description TEXT,
  apply_url TEXT NOT NULL,
  source TEXT NOT NULL,
  date_posted TIMESTAMP WITH TIME ZONE,
  date_collected TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- Resume analyses table
CREATE TABLE resume_analyses (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  name TEXT,
  email TEXT,
  phone TEXT,
  skills TEXT[] NOT NULL,
  education JSONB NOT NULL DEFAULT '[]'::jsonb,
  experience JSONB NOT NULL DEFAULT '[]'::jsonb,
  projects JSONB NOT NULL DEFAULT '[]'::jsonb,
  certifications TEXT[] NOT NULL DEFAULT '{}'::text[],
  completeness_score INTEGER NOT NULL DEFAULT 0,
  suggestions TEXT[] NOT NULL DEFAULT '{}'::text[],
  extracted_text TEXT,
  analyzed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Job bookmarks table
CREATE TABLE job_bookmarks (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  bookmarked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, job_id)
);

-- Job matches table
CREATE TABLE job_matches (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  total_score INTEGER NOT NULL,
  skills_score INTEGER NOT NULL,
  tech_score INTEGER NOT NULL,
  experience_score INTEGER NOT NULL,
  education_score INTEGER NOT NULL,
  keyword_score INTEGER NOT NULL,
  matched_skills TEXT[] NOT NULL DEFAULT '{}'::text[],
  matched_tech TEXT[] NOT NULL DEFAULT '{}'::text[],
  matched_keywords TEXT[] NOT NULL DEFAULT '{}'::text[],
  missing_skills TEXT[] NOT NULL DEFAULT '{}'::text[],
  missing_tech TEXT[] NOT NULL DEFAULT '{}'::text[],
  missing_keywords TEXT[] NOT NULL DEFAULT '{}'::text[],
  strengths TEXT[] NOT NULL DEFAULT '{}'::text[],
  weaknesses TEXT[] NOT NULL DEFAULT '{}'::text[],
  recommendations TEXT[] NOT NULL DEFAULT '{}'::text[],
  resume_version TIMESTAMP WITH TIME ZONE,
  calculated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, job_id)
);

-- Application status enum
CREATE TYPE application_status AS ENUM (
  'saved',
  'applied',
  'assessment_scheduled',
  'interview_scheduled',
  'hr_round',
  'technical_round',
  'offer_received',
  'rejected',
  'withdrawn'
);

-- Application source enum
CREATE TYPE application_source AS ENUM (
  'linkedin',
  'internshala',
  'company_website',
  'referral',
  'job_board',
  'other'
);

-- Note type enum
CREATE TYPE note_type AS ENUM (
  'general',
  'interview_feedback',
  'preparation',
  'follow_up'
);

-- Reminder type enum
CREATE TYPE reminder_type AS ENUM (
  'assessment',
  'interview',
  'deadline',
  'follow_up'
);

-- Job applications table
CREATE TABLE job_applications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  job_title TEXT NOT NULL,
  job_location TEXT,
  application_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  source application_source NOT NULL DEFAULT 'other',
  job_url TEXT,
  status application_status NOT NULL DEFAULT 'saved',
  personal_notes TEXT,
  priority INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Application notes table
CREATE TABLE application_notes (
  id SERIAL PRIMARY KEY,
  application_id INTEGER NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  note_type note_type NOT NULL DEFAULT 'general',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Application reminders table
CREATE TABLE application_reminders (
  id SERIAL PRIMARY KEY,
  application_id INTEGER NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  reminder_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  reminder_type reminder_type NOT NULL DEFAULT 'deadline',
  is_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes for better performance
CREATE INDEX idx_job_applications_user_id ON job_applications(user_id);
CREATE INDEX idx_job_applications_status ON job_applications(status);
CREATE INDEX idx_job_applications_application_date ON job_applications(application_date);
CREATE INDEX idx_application_notes_application_id ON application_notes(application_id);
CREATE INDEX idx_application_reminders_user_id ON application_reminders(user_id);
CREATE INDEX idx_application_reminders_date ON application_reminders(reminder_date);