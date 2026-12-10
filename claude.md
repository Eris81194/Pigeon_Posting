# Front End 
Users: library staff who lend books to members. 
Stack: React + Vite + TypeScript + Supabase (supabase-js) 

## Database schema (do not change) 

USER(Username VARCHAR(15) PK, age INT, bio VARCHAR(500)
, location VARCHAR(50), gender VARCHAR(10), E-mail VARCHAR(30), last_active DATETIME, name VARCHAR(15), language VARCHAR(20))

POSTCARD (Post_ID INT auto-generated, Country VARCHAR(50), Text VARCHAR(2500), date DATE FK→STAMP, STP_ID INT FK → STAMP, IMG_ID INT FK → IMAGE , Username VARCHAR(15) FK → USER, Edited_Time TIME)

IMAGE(IMG_ID INT PK auto-generated, Country VARCHAR(50), File VARCHAR(250))

STAMP(STP_ID INT PK auto-generated, Country VARCHAR(50), File VARCHAR(250))

SEND(s_usr VARCHAR(15) FK -> USER, r_usr VARCHAR(15) FK -> USER, Post_ID INT PK FK -> POSTCARD)

INTEREST(Inter_ID  INT PK auto-generated, Type VARCHAR(10), Name VARCHAR(10))

USER_INTEREST (Inter_ID  INT PK FK → INTEREST auto-generated, Username VARCHAR(15) PK FK→ USER)

## Functions (call with supabase.rpc) 
record_interest(p_username VARCHAR(15), p_interest_ids INT) RETURNS LISTS 
show_recommendation(p_username VARCHAR(15)) RETURNS LIST
create_postcard(p_username VARCHAR(15), p_img_id INT, p_stp_id INT, p_text VARCHAR(2500), p_country VARCHAR(50)) RETURNS INT
send_postcard(p_post_id INT, p_sender VARCHAR(15), p_receiver VARCHAR(15)) RETURNS TIMESTAMPTZ 


## Rules 
- Do not modify the database schema. - Use column names exactly as in the schema. - Never set id columns (member_id, book_id, borrow_id); the database generates them. - Write to several tables: always call a function with rpc(). - Use the client in src/supabaseClient.ts; do not create another. - Never put a secret key in the front end. - Check error after every Supabase call; show error.message

## User stories 
US1 Match by interests: list postcard recipients who share at least one interest with me, showing username and shared_interests.
US2 Browse local designs: list stamps and postcards that match my location, showing name, type and location.
US3 Send postcard and view history: send a postcard to a recipient, and list all postcards I have sent, showing recipient, sent_at and status. 
US4 Admin dashboard: as an admin, I want a dashboard where I can (a) add an interest to INTEREST (Type, Name), and (b) upload an image file for a STAMP or an IMAGE to its Supabase Storage bucket and save the file path in the matching table's File column (with Country). 
- Upload the file to the bucket first, then insert the row with the returned path; if the insert fails, remove the uploaded file. Each insert touches one table, so a direct supabase insert is fine; do not send Inter_ID, STP_ID or IMG_ID. 
- Use separate buckets for stamps and images (names to be confirmed). Store only the path in File (max 250 chars). 
- Respect INTEREST limits: Type and Name are max 10 characters. 
- Restrict the dashboard to admin users via Supabase Auth and RLS/storage policies; never use the service-role key in the front end. 
- Check error after every call (including storage uploads) and show error.message. 
