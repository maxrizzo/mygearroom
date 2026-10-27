CREATE TABLE public.items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  brand text, model text, photo_path text,
  quantity int NOT NULL DEFAULT 1,
  category text NOT NULL DEFAULT 'other',
  sports text[] NOT NULL DEFAULT '{}',
  weight_g int,
  storage_location text,
  purchase_date date, manufacture_date date, retirement_date date,
  status text NOT NULL DEFAULT 'active',
  notes text,
  layer_type text, temp_min numeric, temp_max numeric,
  waterproof boolean NOT NULL DEFAULT false,
  windproof boolean NOT NULL DEFAULT false,
  per_day boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.items TO authenticated;
GRANT ALL ON public.items TO service_role;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own items" ON public.items FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.trip_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  sport text NOT NULL DEFAULT 'backpacking',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trip_templates TO authenticated;
GRANT ALL ON public.trip_templates TO service_role;
ALTER TABLE public.trip_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own templates" ON public.trip_templates FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.template_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  template_id uuid NOT NULL REFERENCES public.trip_templates(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  mode text NOT NULL DEFAULT 'always',
  UNIQUE (template_id, item_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.template_items TO authenticated;
GRANT ALL ON public.template_items TO service_role;
ALTER TABLE public.template_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own template items" ON public.template_items FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  template_id uuid REFERENCES public.trip_templates(id) ON DELETE SET NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status text NOT NULL DEFAULT 'upcoming',
  notes text,
  itinerary jsonb NOT NULL DEFAULT '[]'::jsonb,
  weather jsonb,
  weather_fetched_at timestamptz,
  report_notes text,
  report_done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trips TO authenticated;
GRANT ALL ON public.trips TO service_role;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own trips" ON public.trips FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE public.trip_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  trip_id uuid NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  quantity int NOT NULL DEFAULT 1,
  packed boolean NOT NULL DEFAULT false,
  source text NOT NULL DEFAULT 'template',
  suggestion_status text,
  reason text,
  usage text,
  UNIQUE (trip_id, item_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.trip_items TO authenticated;
GRANT ALL ON public.trip_items TO service_role;
ALTER TABLE public.trip_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own trip items" ON public.trip_items FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "own photos read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'gear-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "own photos insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'gear-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "own photos update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'gear-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "own photos delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'gear-photos' AND (storage.foldername(name))[1] = auth.uid()::text);