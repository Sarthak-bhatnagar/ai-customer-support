from dataclasses import dataclass, field

from app.ai.schemas import Issue

RETURN_WINDOW_DAYS = 30  # Amazon return window, counted from delivery
WARRANTY_DAYS = 365      # 1 year on manufacturing faults

# Steps where the reply goes to the customer, because they have to check or send something first.
CUSTOMER_STEPS = {"ask-details", "amazon-return"}

# Which problems are valid for which product. Anything else is unexpected and goes to a person.
PROBLEMS_BY_PRODUCT = {
    "jersey": {
        "wrong-size",
        "wrong-jersey-delivered",
        "peeling-badge-or-print",
        "loose-threads-or-split-seam",
    },
    "accessory": {
        "missing-keychain-clasp",
        "faded-print-or-torn-item",
        "wrong-item-delivered",
    },
}

# Problems a colleague always handles, whatever the details are.
ESCALATE_PROBLEMS = {
    "wrong-jersey-delivered",
    "wrong-item-delivered",
    "peeling-badge-or-print",
    "loose-threads-or-split-seam",
    "faded-print-or-torn-item",
}

# Manufacturing faults. They are covered for WARRANTY_DAYS after delivery.
WARRANTY_PROBLEMS = {
    "peeling-badge-or-print",
    "loose-threads-or-split-seam",
    "faded-print-or-torn-item",
}


@dataclass
class Resolution:
    step: str
    missing: list[str] = field(default_factory=list)
    reason: str = ""


def resolve_issue(issue: Issue) -> str:
    """Decide the next step for a reported problem. The model reports, Python decides."""
    return resolve(issue).step


def resolve(issue: Issue) -> Resolution:
    if issue.problem not in PROBLEMS_BY_PRODUCT.get(issue.product, set()):
        return Resolution("escalate", reason="Unexpected product and problem combination.")

    if issue.problem in ESCALATE_PROBLEMS:
        reason = "A colleague handles this problem."
        if (
            issue.problem in WARRANTY_PROBLEMS
            and issue.days_since_delivery is not None
            and issue.days_since_delivery > WARRANTY_DAYS
        ):
            reason += " Delivered more than 1 year ago, so it may be outside the warranty."
        return Resolution("escalate", reason=reason)

    missing = missing_details(issue)
    if missing:
        return Resolution("ask-details", missing=missing)

    if issue.problem == "wrong-size":
        if issue.printed_name_number:
            return Resolution(
                "escalate",
                reason="Printed name and number: returns only if faulty, a colleague decides.",
            )
        if issue.days_since_delivery > RETURN_WINDOW_DAYS:
            return Resolution("escalate", reason="The 30-day return window has closed.")
        return Resolution("amazon-return")

    if issue.problem == "missing-keychain-clasp":
        return Resolution("ship-part")

    # Anything unexpected goes to a person.
    return Resolution("escalate", reason="No rule covers this problem.")


def missing_details(issue: Issue) -> list[str]:
    """Details we still need from the customer before the next step."""
    missing = []
    if not issue.order_number:
        missing.append("order_number")
    if issue.product == "jersey":
        if not issue.club:
            missing.append("club")
        if not issue.kit:
            missing.append("kit")
        if not issue.size:
            missing.append("size")
    elif not issue.kit:  # accessories use kit for the item name
        missing.append("kit")
    if issue.problem == "wrong-size":
        if issue.days_since_delivery is None:
            missing.append("days_since_delivery")
        if issue.printed_name_number is None:
            missing.append("printed_name_number")
    return missing