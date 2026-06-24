-- Recommendation type enum
CREATE TYPE recommendation_type AS ENUM (
  'strongly_recommended',
  'recommended_after_improvements',
  'not_recommended'
);

-- Question category enum
CREATE TYPE question_category AS ENUM (
  'technical',
  'behavioral',
  'hr'
);

-- Application AI Analysis table
CREATE TABLE application_ai_analysis (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  readiness_score INTEGER NOT NULL,
  recommendation_type recommendation_type NOT NULL,
  strengths TEXT[] NOT NULL,
  missing_skills TEXT[] NOT NULL,
  improvement_areas TEXT[] NOT NULL,
  recommendations TEXT[] NOT NULL,
  missing_keywords TEXT[] NOT NULL,
  ats_tips TEXT[] NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, job_id)
);

-- Generated Cover Letters table
CREATE TABLE generated_cover_letters (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  edited_content TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX unique_user_job_version_idx ON generated_cover_letters(user_id, job_id, version);

-- Interview Preparation Sets table
CREATE TABLE interview_preparation_sets (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  technical_questions TEXT[] NOT NULL,
  behavioral_questions TEXT[] NOT NULL,
  hr_questions TEXT[] NOT NULL,
  topics_to_revise TEXT[] NOT NULL,
  key_concepts TEXT[] NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, job_id)
);

-- Indexes for better performance
CREATE INDEX idx_application_ai_analysis_user_id ON application_ai_analysis(user_id);
CREATE INDEX idx_application_ai_analysis_job_id ON application_ai_analysis(job_id);
CREATE INDEX idx_generated_cover_letters_user_id ON generated_cover_letters(user_id);
CREATE INDEX idx_interview_preparation_sets_user_id ON interview_preparation_sets(user_id);