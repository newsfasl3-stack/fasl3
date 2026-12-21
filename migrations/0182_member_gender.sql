-- جنسیت عضو برای خطاب درست در پیشخوان (آقای/خانم)
ALTER TABLE member_profiles ADD COLUMN gender TEXT CHECK (gender IN ('male','female'));
