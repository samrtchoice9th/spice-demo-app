CREATE TYPE public.app_role AS ENUM ('admin', 'user', 'super_admin', 'shop_owner', 'staff');

-- Shops
CREATE TABLE public.shops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  owner_id uuid,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'suspended')),
  address text,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shops TO authenticated;
GRANT ALL ON public.shops TO service_role;
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.shop_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid REFERENCES public.shops(id) ON DELETE CASCADE NOT NULL,
  user_id uuid NOT NULL,
  role text NOT NULL DEFAULT 'staff' CHECK (role IN ('owner', 'admin', 'staff')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (shop_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shop_members TO authenticated;
GRANT ALL ON public.shop_members TO service_role;
ALTER TABLE public.shop_members ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.shop_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid REFERENCES public.shops(id) ON DELETE CASCADE NOT NULL,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'staff' CHECK (role IN ('staff')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shop_invitations TO authenticated;
GRANT ALL ON public.shop_invitations TO service_role;
ALTER TABLE public.shop_invitations ENABLE ROW LEVEL SECURITY;

-- Helper functions
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;

CREATE OR REPLACE FUNCTION public.get_user_shop_id(_user_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT shop_id FROM public.shop_members WHERE user_id = _user_id ORDER BY created_at ASC LIMIT 1 $$;

CREATE OR REPLACE FUNCTION public.is_shop_member(_user_id uuid, _shop_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.shop_members WHERE user_id = _user_id AND shop_id = _shop_id) $$;

CREATE OR REPLACE FUNCTION public.get_shop_role(_user_id uuid, _shop_id uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT role FROM public.shop_members WHERE user_id = _user_id AND shop_id = _shop_id LIMIT 1 $$;

-- user_roles policies
CREATE POLICY "Users can read own role" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Super admin can manage all roles" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin')) WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- shops policies
CREATE POLICY "Members can read own shop" ON public.shops FOR SELECT TO authenticated
  USING (public.is_shop_member(auth.uid(), id) OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Super admin can manage all shops" ON public.shops FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin')) WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- shop_members policies
CREATE POLICY "Members can read own shop members" ON public.shop_members FOR SELECT TO authenticated
  USING (public.is_shop_member(auth.uid(), shop_id) OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Shop admin/owner can manage members" ON public.shop_members FOR ALL TO authenticated
  USING (public.get_shop_role(auth.uid(), shop_id) IN ('owner', 'admin') OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.get_shop_role(auth.uid(), shop_id) IN ('owner', 'admin') OR public.has_role(auth.uid(), 'super_admin'));

-- shop_invitations policies
CREATE POLICY "Shop admin can manage invitations" ON public.shop_invitations FOR ALL TO authenticated
  USING (public.get_shop_role(auth.uid(), shop_id) IN ('owner', 'admin') OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.get_shop_role(auth.uid(), shop_id) IN ('owner', 'admin') OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Invited user can read own invitation" ON public.shop_invitations FOR SELECT TO authenticated
  USING (lower(email) = lower(auth.jwt() ->> 'email'));

-- Customers / suppliers
CREATE TABLE public.customers (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_id uuid REFERENCES public.shops(id) ON DELETE CASCADE,
  name text NOT NULL,
  phone text,
  whatsapp_number text,
  address text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (shop_id, phone)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shop_customers_all" ON public.customers FOR ALL TO authenticated
  USING (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));

CREATE TABLE public.suppliers (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  shop_id uuid REFERENCES public.shops(id) ON DELETE CASCADE,
  name text NOT NULL,
  phone text,
  whatsapp_number text,
  address text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (shop_id, phone)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.suppliers TO authenticated;
GRANT ALL ON public.suppliers TO service_role;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shop_suppliers_all" ON public.suppliers FOR ALL TO authenticated
  USING (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));

-- Products
CREATE TABLE public.products (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  current_stock numeric(10,2) NOT NULL DEFAULT 0,
  price numeric(10,2) NOT NULL DEFAULT 0,
  avg_cost numeric NOT NULL DEFAULT 0,
  user_id uuid,
  shop_id uuid REFERENCES public.shops(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT products_name_shop_unique UNIQUE (name, shop_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shop_products_all" ON public.products FOR ALL TO authenticated
  USING (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));
CREATE INDEX idx_products_name ON public.products(name);

-- Receipts
CREATE TABLE public.receipts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  type text NOT NULL,
  total_amount numeric(10,2) NOT NULL,
  date text NOT NULL,
  time text NOT NULL,
  note text,
  user_id uuid,
  shop_id uuid REFERENCES public.shops(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  paid_amount numeric NOT NULL DEFAULT 0,
  due_amount numeric NOT NULL DEFAULT 0,
  due_date text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.receipts TO authenticated;
GRANT ALL ON public.receipts TO service_role;
ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shop_receipts_all" ON public.receipts FOR ALL TO authenticated
  USING (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));
CREATE INDEX idx_receipts_type ON public.receipts(type);
CREATE INDEX idx_receipts_date ON public.receipts(date);

CREATE TABLE public.receipt_items (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  receipt_id uuid REFERENCES public.receipts(id) ON DELETE CASCADE NOT NULL,
  item_name text NOT NULL,
  qty numeric(10,2) NOT NULL,
  price numeric(10,2) NOT NULL,
  total numeric(10,2) NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.receipt_items TO authenticated;
GRANT ALL ON public.receipt_items TO service_role;
ALTER TABLE public.receipt_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shop_receipt_items_all" ON public.receipt_items FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.receipts r WHERE r.id = receipt_items.receipt_id
    AND (r.shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))))
  WITH CHECK (EXISTS (SELECT 1 FROM public.receipts r WHERE r.id = receipt_items.receipt_id
    AND (r.shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))));
CREATE INDEX idx_receipt_items_receipt_id ON public.receipt_items(receipt_id);
CREATE INDEX idx_receipt_items_item_name ON public.receipt_items(item_name);

-- Payments
CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_id uuid REFERENCES public.receipts(id) ON DELETE CASCADE NOT NULL,
  customer_id uuid,
  supplier_id uuid,
  amount numeric NOT NULL CHECK (amount > 0),
  payment_type text NOT NULL CHECK (payment_type IN ('in', 'out')),
  payment_method text NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'bank', 'other')),
  note text,
  shop_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shop_payments_all" ON public.payments FOR ALL TO authenticated
  USING (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));

-- Accounts & day book
CREATE OR REPLACE FUNCTION public.set_day_book_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public
AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TABLE public.accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT accounts_name_not_blank CHECK (btrim(name) <> '')
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.accounts TO authenticated;
GRANT ALL ON public.accounts TO service_role;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shop_accounts_all" ON public.accounts FOR ALL TO authenticated
  USING (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));
CREATE UNIQUE INDEX accounts_shop_name_unique_idx ON public.accounts (shop_id, lower(btrim(name)));
CREATE TRIGGER set_accounts_updated_at BEFORE UPDATE ON public.accounts
  FOR EACH ROW EXECUTE FUNCTION public.set_day_book_updated_at();

CREATE TABLE public.day_book_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  entry_date date NOT NULL,
  account_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE RESTRICT,
  description text NOT NULL DEFAULT '',
  debit numeric(14,2),
  credit numeric(14,2),
  entry_order integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT day_book_one_sided_amount CHECK (
    (debit IS NOT NULL AND debit > 0 AND credit IS NULL)
    OR (credit IS NOT NULL AND credit > 0 AND debit IS NULL)),
  CONSTRAINT day_book_entry_order_nonnegative CHECK (entry_order >= 0)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.day_book_entries TO authenticated;
GRANT ALL ON public.day_book_entries TO service_role;
ALTER TABLE public.day_book_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shop_day_book_entries_select" ON public.day_book_entries FOR SELECT TO authenticated
  USING (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "shop_day_book_entries_insert" ON public.day_book_entries FOR INSERT TO authenticated
  WITH CHECK ((shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
    AND EXISTS (SELECT 1 FROM public.accounts a WHERE a.id = account_id AND a.shop_id = day_book_entries.shop_id));
CREATE POLICY "shop_day_book_entries_update" ON public.day_book_entries FOR UPDATE TO authenticated
  USING (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK ((shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'))
    AND EXISTS (SELECT 1 FROM public.accounts a WHERE a.id = account_id AND a.shop_id = day_book_entries.shop_id));
CREATE POLICY "shop_day_book_entries_delete" ON public.day_book_entries FOR DELETE TO authenticated
  USING (shop_id = public.get_user_shop_id(auth.uid()) OR public.has_role(auth.uid(), 'super_admin'));
CREATE INDEX day_book_entries_shop_date_order_idx ON public.day_book_entries (shop_id, entry_date, entry_order, created_at);
CREATE TRIGGER set_day_book_entries_updated_at BEFORE UPDATE ON public.day_book_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_day_book_updated_at();

CREATE TABLE public.day_book_closures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  closure_date date NOT NULL,
  opening_balance numeric NOT NULL DEFAULT 0,
  total_credit numeric NOT NULL DEFAULT 0,
  total_debit numeric NOT NULL DEFAULT 0,
  closing_balance numeric NOT NULL DEFAULT 0,
  is_closed boolean NOT NULL DEFAULT true,
  closed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (shop_id, closure_date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.day_book_closures TO authenticated;
GRANT ALL ON public.day_book_closures TO service_role;
ALTER TABLE public.day_book_closures ENABLE ROW LEVEL SECURITY;
CREATE POLICY "shop_day_book_closures_all" ON public.day_book_closures FOR ALL TO authenticated
  USING (public.is_shop_member(auth.uid(), shop_id) OR public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.is_shop_member(auth.uid(), shop_id) OR public.has_role(auth.uid(), 'super_admin'));
CREATE TRIGGER set_day_book_closures_updated_at BEFORE UPDATE ON public.day_book_closures
  FOR EACH ROW EXECUTE FUNCTION public.set_day_book_updated_at();
CREATE INDEX idx_day_book_closures_shop_date ON public.day_book_closures (shop_id, closure_date DESC);

-- The single shop
INSERT INTO public.shops (id, name, status) VALUES ('a0000000-0000-0000-0000-000000000001', 'Ak Spice', 'active');

-- Signup: every user joins the single shop; the owner email becomes super admin
CREATE OR REPLACE FUNCTION public.handle_new_user_role()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _shop_id uuid := 'a0000000-0000-0000-0000-000000000001';
BEGIN
  IF lower(NEW.email) = 'smartchoice9thmile@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'super_admin') ON CONFLICT DO NOTHING;
    INSERT INTO public.shop_members (shop_id, user_id, role) VALUES (_shop_id, NEW.id, 'owner') ON CONFLICT DO NOTHING;
    UPDATE public.shops SET owner_id = NEW.id WHERE id = _shop_id AND owner_id IS NULL;
    RETURN NEW;
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'staff') ON CONFLICT DO NOTHING;
  INSERT INTO public.shop_members (shop_id, user_id, role) VALUES (_shop_id, NEW.id, 'staff') ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_role
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_role();
