INSERT INTO providers (auth_user_id, name, email)
SELECT id, 'Admin', 'saresovav@gmail.com'
FROM auth.users
WHERE email = 'saresovav@gmail.com';
