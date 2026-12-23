CREATE OR REPLACE FUNCTION update_postcard(p_post_id int, p_username text, p_img_id int, p_stp_id int, p_text text, p_country text)
returns INT
LANGUAGE plpgsql
AS $$
begin
  if exists (select 1 from send where post_id = p_post_id) then
    raise exception 'Postcard % has already been sent', p_post_id;
  end if;

  update postcard
  set "IMG_ID" = p_img_id, "STP_ID" = p_stp_id, "text" = p_text,
      "Country" = p_country, "Edited_Time" = now()
  where "Post_ID" = p_post_id and "Username" = p_username;

  if not found then
    raise exception 'Postcard % does not exist or does not belong to %', p_post_id, p_username;
  end if;
  return p_post_id;
end;
$$;