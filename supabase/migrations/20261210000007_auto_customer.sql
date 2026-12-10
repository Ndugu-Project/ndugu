-- =====================================================================
-- Profil client créé automatiquement dès que le numéro est vérifié.
-- Le prénom et le nom viennent des données envoyées par l'app à l'inscription
-- (signInWithOtp → options.data.first_name / last_name).
-- Les comptes équipe (e-mail, sans téléphone) ne sont pas concernés.
-- =====================================================================
create or replace function private.create_customer_from_auth()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.phone_confirmed_at is not null and coalesce(new.phone, '') <> '' then
    insert into public.customers (id, first_name, last_name, phone)
    values (
      new.id,
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'first_name'), ''), 'Client'),
      coalesce(nullif(trim(new.raw_user_meta_data ->> 'last_name'), ''), 'Ndugu'),
      new.phone
    )
    on conflict (id) do nothing;
  end if;
  return new;
end
$$;

create trigger on_auth_user_phone_confirmed
  after insert or update of phone_confirmed_at on auth.users
  for each row execute function private.create_customer_from_auth();

-- Comptes déjà vérifiés sans profil
insert into public.customers (id, first_name, last_name, phone)
select u.id,
       coalesce(nullif(trim(u.raw_user_meta_data ->> 'first_name'), ''), 'Client'),
       coalesce(nullif(trim(u.raw_user_meta_data ->> 'last_name'), ''), 'Ndugu'),
       u.phone
from auth.users u
where u.phone_confirmed_at is not null and coalesce(u.phone, '') <> ''
on conflict do nothing;
