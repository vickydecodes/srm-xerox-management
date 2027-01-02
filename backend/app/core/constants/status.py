from enum import Enum


class OrderStatus(str, Enum):
    DRAFT = "draft"
    PENDING = "pending"
    PENDING_BRANCH_APPROVAL = "pending_branch_approval"
    APPROVED = "approved"
    REJECTED = "rejected"
    IN_PROGRESS = "in_progress"
    READY_FOR_PICKUP = "ready_for_pickup"
    DELIVERED = "delivered"


class ApprovalStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class BillStatus(str, Enum):
    PAID = "PAID"
    UNPAID = "UNPAID"


class PaymentMethod(str, Enum):
    CASH = "CASH"
    UPI = "UPI"
    CREDIT = "CREDIT"
