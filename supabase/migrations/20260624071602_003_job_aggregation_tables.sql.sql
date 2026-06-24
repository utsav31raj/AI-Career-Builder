-- Job Source Enum
CREATE TYPE job_source AS ENUM (
  'linkedin', 'indeed', 'naukri', 'internshala', 'wellfound', 'unstop',
  'glassdoor', 'foundit', 'cutshort', 'hirist', 'yc', 'company_portal',
  'greenhouse', 'lever'
);

-- Employment Type Enum
CREATE TYPE employment_type AS ENUM (
  'full_time', 'part_time', 'contract', 'internship', 'freelance'
);

-- Experience Level Enum
CREATE TYPE experience_level AS ENUM (
  'entry', 'junior', 'mid', 'senior', 'lead', 'manager', 'director'
);

-- Recommendation Category Enum
CREATE TYPE recommendation_category AS ENUM (
  'apply_immediately', 'good_fit', 'low_priority'
);

-- Priority Tag Enum
CREATE TYPE priority_tag AS ENUM (
  'high', 'medium', 'low'
);

-- Aggregated Jobs Table
CREATE TABLE aggregated_jobs (
  id SERIAL PRIMARY KEY,
  external_id TEXT NOT NULL,
  source job_source NOT NULL,
  company TEXT NOT NULL,
  company_logo TEXT,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  remote BOOLEAN NOT NULL DEFAULT FALSE,
  employment_type employment_type,
  experience_level experience_level,
  salary_min INTEGER,
  salary_max INTEGER,
  skills TEXT[] NOT NULL DEFAULT '{}',
  technologies TEXT[] NOT NULL DEFAULT '{}',
  benefits TEXT[] NOT NULL DEFAULT '{}',
  posted_date TIMESTAMP,
  application_url TEXT NOT NULL,
  company_website TEXT,
  job_type TEXT,
  is_new BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_external_source UNIQUE (external_id, source)
);

CREATE INDEX aggregated_jobs_source_idx ON aggregated_jobs(source);
CREATE INDEX aggregated_jobs_posted_date_idx ON aggregated_jobs(posted_date);

-- Bookmarked Jobs Table
CREATE TABLE bookmarked_jobs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  aggregated_job_id INTEGER NOT NULL REFERENCES aggregated_jobs(id) ON DELETE CASCADE,
  notes TEXT,
  priority_tag priority_tag,
  apply_later BOOLEAN NOT NULL DEFAULT FALSE,
  bookmarked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_user_bookmark UNIQUE (user_id, aggregated_job_id)
);

-- Saved Searches Table
CREATE TABLE saved_searches (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  keywords TEXT,
  locations TEXT[] NOT NULL DEFAULT '{}',
  sources job_source[] DEFAULT '{}',
  employment_types employment_type[] DEFAULT '{}',
  experience_levels experience_level[] DEFAULT '{}',
  remote_only BOOLEAN NOT NULL DEFAULT FALSE,
  salary_min INTEGER,
  salary_max INTEGER,
  skills TEXT[] NOT NULL DEFAULT '{}',
  last_run_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX saved_searches_user_idx ON saved_searches(user_id);

-- Notification Preferences Table
CREATE TABLE notification_preferences (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE UNIQUE,
  new_matching_jobs BOOLEAN NOT NULL DEFAULT TRUE,
  high_match_jobs BOOLEAN NOT NULL DEFAULT TRUE,
  saved_search_updates BOOLEAN NOT NULL DEFAULT TRUE,
  email_notifications BOOLEAN NOT NULL DEFAULT FALSE,
  push_notifications BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Job Source Sync Logs Table
CREATE TABLE job_source_sync_logs (
  id SERIAL PRIMARY KEY,
  source job_source NOT NULL,
  sync_started_at TIMESTAMP WITH TIME ZONE NOT NULL,
  sync_completed_at TIMESTAMP WITH TIME ZONE,
  status TEXT NOT NULL,
  jobs_found INTEGER NOT NULL DEFAULT 0,
  jobs_added INTEGER NOT NULL DEFAULT 0,
  jobs_updated INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX job_sync_logs_source_idx ON job_source_sync_logs(source);
CREATE INDEX job_sync_logs_started_idx ON job_source_sync_logs(sync_started_at);