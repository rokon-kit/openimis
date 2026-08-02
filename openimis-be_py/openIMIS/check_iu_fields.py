from core.models import InteractiveUser
for f in InteractiveUser._meta.get_fields():
    print(f.name)
