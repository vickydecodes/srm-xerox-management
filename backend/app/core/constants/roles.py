from enum import Enum


class Role(str, Enum):
    SUPER_ADMIN = "super_admin"
    BRANCH_ADMIN = "branch_admin"
    MANAGER = "manager"
    DEPARTMENT_ADMIN = "department_admin"
    SHOP_ADMIN = "shop_admin"
    STAFF = "staff"


ALL_ROLES = [r.value for r in Role]
