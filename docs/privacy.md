# Privacy (GDPR + Saudi PDPL)

The policy text lives in `web/src/lib/i18n.ts` (`privacy.*`, EN + AR) and is shown at `/privacy`.
Have it reviewed by a lawyer before the public launch.

## Settings

- `NEXT_PUBLIC_PRIVACY_EMAIL` on the static site: the contact address shown in the policy.
  Until it is set, the page shows "[contact email to be added]".

## What users can do

- **Me > Download my data**: JSON copy of account, profile, clothes and plans (right of access/portability).
- **Me > Delete all my data**: clears the wardrobe on the phone and in the account.
- **Me > Delete my account**: calls `delete_my_account()` and erases the login, closet,
  AI credits, survey answers and waitlist entry (right to erasure).
- **/privacy#unsubscribe**: takes an email off the waitlist (`waitlist_unsubscribe`).

## Database functions (Supabase migration `gdpr_delete_account_and_unsubscribe`)

```sql
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
declare uid uuid := auth.uid(); mail text;
begin
  if uid is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select lower(email) into mail from auth.users where id = uid;
  delete from public.feedback where user_id = uid;
  delete from public.ai_credits where user_id = uid;
  delete from public.closets where user_id = uid;
  delete from public.admins where user_id = uid;
  if mail is not null then delete from public.waitlist where lower(email) = mail; end if;
  delete from auth.users where id = uid;
end; $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

create or replace function public.waitlist_unsubscribe(p_email text)
returns void language sql security definer set search_path = public as $$
  delete from public.waitlist where lower(email) = lower(trim(p_email));
$$;
revoke all on function public.waitlist_unsubscribe(text) from public;
grant execute on function public.waitlist_unsubscribe(text) to anon, authenticated;
```

## Retention promised in the policy

- Survey answers: end of testing, at most 12 months.
- Waitlist emails: until launch news is sent, at most 12 months.
These are not automated yet: delete old rows by hand (or add a scheduled job).
