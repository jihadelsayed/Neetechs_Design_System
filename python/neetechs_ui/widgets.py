# SPDX-License-Identifier: MIT
"""Optional Qt Widgets controls. Importing the base package still needs no Qt."""
from PySide6.QtCore import QEasingCurve, QPropertyAnimation, Qt
from PySide6.QtWidgets import (
    QFormLayout, QFrame, QGraphicsOpacityEffect, QLabel, QPushButton, QSizePolicy,
)

from .tokens import METRICS


class StatusPanel(QFrame):
    """A label/value group for independent system signals. Values are always plain text."""

    def __init__(self, parent=None):
        super().__init__(parent)
        self.setObjectName("panel")
        self.form = QFormLayout(self)
        self.form.setRowWrapPolicy(QFormLayout.WrapLongRows)
        self.form.setFieldGrowthPolicy(QFormLayout.AllNonFixedFieldsGrow)
        self.form.setHorizontalSpacing(32)
        self.form.setVerticalSpacing(METRICS["space_md"])
        self.fields = {}

    def add_status(self, key: str, title: str, value: str = "") -> QLabel:
        if key in self.fields:
            raise ValueError("Duplicate status key")
        caption = QLabel(self)
        caption.setTextFormat(Qt.PlainText)
        caption.setText(title)
        field = QLabel(self)
        field.setTextFormat(Qt.PlainText)
        field.setTextInteractionFlags(Qt.TextSelectableByMouse | Qt.TextSelectableByKeyboard)
        field.setAccessibleName(title)
        field.setWordWrap(True)
        field.setSizePolicy(QSizePolicy.Expanding, QSizePolicy.Preferred)
        field.setText(value)
        self.form.addRow(caption, field)
        self.fields[key] = field
        return field


def action_button(text: str, callback, *, variant="default", parent=None) -> QPushButton:
    if variant not in ("accent", "danger", "default"):
        raise ValueError("Unknown button variant")
    item = QPushButton(text, parent)
    item.setProperty("variant", variant)
    item.clicked.connect(callback)
    return item


def fade_in(widget, *, reduced_motion: bool):
    """Own only the transition effect. Preserve unrelated graphics effects."""
    previous = widget.graphicsEffect()
    if previous is not None:
        if previous.objectName() != "neetechs-fade":
            return
        widget.setGraphicsEffect(None)
    if reduced_motion:
        return
    effect = QGraphicsOpacityEffect(widget)
    effect.setObjectName("neetechs-fade")
    widget.setGraphicsEffect(effect)
    animation = QPropertyAnimation(effect, b"opacity", effect)
    animation.setDuration(140)
    animation.setStartValue(0.68)
    animation.setEndValue(1.0)
    animation.setEasingCurve(QEasingCurve.OutCubic)
    animation.finished.connect(lambda: widget.setGraphicsEffect(None))
    animation.start()
