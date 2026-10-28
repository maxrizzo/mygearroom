ALTER TABLE public.trips ADD COLUMN needs_review boolean NOT NULL DEFAULT false;
ALTER TABLE public.trips ADD COLUMN calendar_event_id text;
ALTER TABLE public.trips ADD COLUMN sport text;
CREATE UNIQUE INDEX trips_user_calendar_event ON public.trips (user_id, calendar_event_id) WHERE calendar_event_id IS NOT NULL;