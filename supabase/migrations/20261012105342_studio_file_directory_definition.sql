-- Directory rows have no Storage object; the validation trigger still requires
-- their MIME/category reference definition before root or folder creation.
insert into studio.file_type_categories
  (type_name, display_name, icon, allowed_mime_types, max_size_bytes, can_preview)
values ('directory', 'Folder', 'folder', array['inode/directory'], 0, false)
on conflict (type_name) do update
set allowed_mime_types = case
  when studio.file_type_categories.allowed_mime_types @> array['inode/directory']
    then studio.file_type_categories.allowed_mime_types
  else array_append(studio.file_type_categories.allowed_mime_types, 'inode/directory')
end;
