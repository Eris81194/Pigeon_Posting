CREATE OR REPLACE FUNCTION send_postcard(p_post_id int, p_sender text, p_receiver text)
RETURNS timestamptz LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (select 1 from public."Postcard" where p_post_id = "Post_ID" and "Username" = p_sender) THEN
    RAISE EXCEPTION 'Postcard % does not exist or does not belong to %', p_post_id, p_sender;
  END IF;
  IF NOT EXISTS (select 1 from public."Users" where "Username" = p_receiver) THEN
    RAISE EXCEPTION 'Receiver % does not exist', p_receiver;
  END IF;
  INSERT INTO public.send (post_id, s_usr, r_usr) VALUES (p_post_id, p_sender, p_receiver);
  UPDATE public."Postcard" SET date = current_date WHERE "Post_ID" = p_post_id;
  RETURN now();
END; $$;