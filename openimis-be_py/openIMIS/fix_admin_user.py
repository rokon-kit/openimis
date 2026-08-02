from core.models import InteractiveUser, Language, User
from location.models import HealthFacility

hf = HealthFacility.objects.get(code="JMHOS001")
print("HF:", hf, "id:", hf.id)

lang = Language.objects.get(code="en")
print("Lang:", lang)

iu, created = InteractiveUser.objects.get_or_create(
    login_name="admin",
    defaults={
        "last_name": "Admin",
        "other_names": "Administrator",
        "language": lang,
        "audit_user_id": 1,
        "health_facility_id": hf.id,
    }
)
print("created:", created)

# Ensure fields are set/updated even if iu already existed
iu.language = lang
iu.last_name = "Admin"
iu.other_names = "Administrator"
iu.audit_user_id = 1
iu.health_facility_id = hf.id
iu.save()
print("InteractiveUser saved, id:", iu.id)

u = User.objects.get(username="admin")
u.i_user_id = iu.id
u.save()
u.refresh_from_db()
print("u.i_user_id:", u.i_user_id)
print("u.i_user.health_facility_id:", u.i_user.health_facility_id)
print("SUCCESS")
