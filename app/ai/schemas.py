from typing import Literal

from pydantic import BaseModel, Field

Section = Literal[
    "jerseys",
    "accessories",
    "clubs-and-kits",
    "returns-and-warranty",
    "shipping",
    "other",
]


class Classification(BaseModel):
    section: Section
    language: str = Field(description="Language of the latest customer message, e.g. English")
    needs_human: bool = Field(description="True when an always-escalate rule applies")
    reason: str = Field(description="One sentence explaining the classification")
    acknowledgement: str = Field(
        description="Short note to the customer, in their language, that a colleague replies"
    )


class Issue(BaseModel):
    product: Literal["jersey", "accessory"]
    problem: Literal[
        # jerseys
        "wrong-size",
        "wrong-jersey-delivered",
        "peeling-badge-or-print",
        "loose-threads-or-split-seam",
        # accessories
        "missing-keychain-clasp",
        "faded-print-or-torn-item",
        "wrong-item-delivered",
    ]
    order_number: str | None = None
    club: str | None = Field(default=None, description="Club name, e.g. Manchester City")
    kit: str | None = Field(
        default=None, description="Kit or item, e.g. 2026/27 home, classic 1999, knitted scarf"
    )
    size: str | None = Field(default=None, description="Jersey size, e.g. M or 13-14 years")
    days_since_delivery: int | None = None
    part_numbers: list[str] = Field(
        default_factory=list, description="Replacement part numbers, e.g. KC-CLASP"
    )
    printed_name_number: bool | None = Field(
    default=None, description="True when the jersey has a printed name and number"
    )


class AgentReply(BaseModel):
    action: Literal["reply", "escalate"]
    reply: str = Field(description="The email to the customer, plain text")
    reasoning: str = Field(description="Which knowledge base entries you used, and why")
    enough_information: bool = Field(description="True when the knowledge base answers the question")
    promises_an_action: bool = Field(
        description="True when the reply promises a refund, shipment, replacement, date, or call"
    )
    issue: Issue | None = Field(
        default=None, description="Fill in when the customer reports a problem with a product"
    )


class Decision(BaseModel):
    action: Literal["reply", "escalate"]
    section: str
    reply: str
    reason: str
    proposed_action: str | None = None