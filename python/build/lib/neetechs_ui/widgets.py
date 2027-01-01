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


# --- Motion controls ---------------------------------------------------------------------------
# Motion never decides an outcome: confirmation comes from a completed hold, success and failure
# come from the caller, and reduced motion removes scaling and fades but keeps real clocks honest.
from PySide6.QtCore import QTimer, Signal, QVariantAnimation, QSize
from PySide6.QtGui import QColor, QPainter, QPainterPath
from PySide6.QtWidgets import (
    QAbstractButton, QLineEdit, QProgressBar, QStackedLayout, QToolButton, QVBoxLayout, QWidget, QHBoxLayout,
)

from . import motion


class HoldToConfirmButton(QPushButton):
    """Hold to confirm. `confirmed` fires from a timer after the full hold.

    Releasing, moving off the button or losing focus cancels. A click, Enter or an accessibility
    press never confirms: they emit `alternate_requested`, and the application must show its own
    explicit confirmation. This never replaces authentication or authorization.
    """

    confirmed = Signal()
    hold_cancelled = Signal()
    alternate_requested = Signal()

    def __init__(self, text="", parent=None, *, duration_ms=motion.HOLD_DURATION_MS):
        super().__init__(text, parent)
        self.hold_state = "idle"
        self._duration = motion.clamp_hold(duration_ms)
        self._progress = 0.0
        self._timer = QTimer(self)
        self._timer.setSingleShot(True)
        self._timer.timeout.connect(self._finish)
        self._tick = QTimer(self)
        self._tick.setInterval(16)
        self._tick.timeout.connect(self._advance)
        self._elapsed = 0
        self.setProperty("variant", "danger")
        self.setFocusPolicy(Qt.StrongFocus)

    @property
    def duration_ms(self):
        return self._duration

    @property
    def progress(self):
        return self._progress

    def _begin(self):
        if self.hold_state == "holding":
            return
        self.hold_state = "holding"
        self._elapsed = 0
        self._progress = 0.0
        self._timer.start(self._duration)
        self._tick.start()
        self.update()

    def _advance(self):
        self._elapsed += self._tick.interval()
        self._progress = min(1.0, self._elapsed / self._duration)
        self.update()

    def _finish(self):
        if self.hold_state != "holding":
            return
        self._tick.stop()
        self._progress = 1.0
        self.hold_state = "confirmed"
        self.confirmed.emit()
        QTimer.singleShot(400, self._settle)

    def _settle(self):
        if self.hold_state == "confirmed":
            self._progress = 0.0
            self.hold_state = "idle"
            self.update()

    def cancel_hold(self):
        if self.hold_state != "holding":
            return
        self._timer.stop()
        self._tick.stop()
        self._progress = 0.0
        self.hold_state = "idle"
        self.hold_cancelled.emit()
        self.update()

    def mousePressEvent(self, event):
        if event.button() == Qt.LeftButton and self.isEnabled():
            self._begin()
            event.accept()
            return
        super().mousePressEvent(event)

    def mouseMoveEvent(self, event):
        if self.hold_state == "holding" and not self.rect().contains(event.position().toPoint()):
            self.cancel_hold()
        super().mouseMoveEvent(event)

    def mouseReleaseEvent(self, event):
        self.cancel_hold()
        event.accept()

    def keyPressEvent(self, event):
        if event.key() in (Qt.Key_Return, Qt.Key_Enter):
            if not event.isAutoRepeat():
                self.alternate_requested.emit()
            event.accept()
        elif event.key() == Qt.Key_Space:
            if not event.isAutoRepeat():
                self._begin()
            event.accept()
        else:
            super().keyPressEvent(event)

    def keyReleaseEvent(self, event):
        if event.key() == Qt.Key_Space and not event.isAutoRepeat():
            self.cancel_hold()
            event.accept()
        else:
            super().keyReleaseEvent(event)

    def focusOutEvent(self, event):
        self.cancel_hold()
        super().focusOutEvent(event)

    def hideEvent(self, event):
        self.cancel_hold()
        super().hideEvent(event)

    def paintEvent(self, event):
        super().paintEvent(event)
        if self._progress > 0:
            painter = QPainter(self)
            colour = QColor(self.palette().color(self.palette().ColorRole.Highlight))
            colour.setAlpha(80)
            width = round(self.width() * self._progress)
            x = self.width() - width if self.layoutDirection() == Qt.RightToLeft else 0
            painter.fillRect(x, 0, width, self.height(), colour)


class ActionButton(QPushButton):
    """A button for work that takes a while.

    Connect to `activated`, not `clicked`: while busy every input path is refused without disabling
    the button, so focus, name and size stay put. Set `busy`/`progress` from the real operation and
    call `set_outcome` only with its real result. Starting a new operation clears the old outcome.
    """

    activated = Signal()

    def __init__(self, text="", parent=None):
        super().__init__(text, parent)
        self._busy = False
        self._outcome = ""
        self._bar = QProgressBar(self)
        self._bar.setTextVisible(False)
        self._bar.setFixedHeight(3)
        self._bar.hide()
        self._bar.setAttribute(Qt.WA_TransparentForMouseEvents)
        self._bar.setAccessibleName("Progress")
        super().clicked.connect(self._on_clicked)

    @property
    def busy(self):
        return self._busy

    @property
    def outcome(self):
        return self._outcome

    @property
    def progress_bar(self):
        return self._bar

    def _on_clicked(self):
        if not self._busy:
            self.activated.emit()

    def set_busy(self, busy):
        self._busy = bool(busy)
        if self._busy:
            self._outcome = ""
            self._bar.setRange(0, 0)
        self._refresh()

    def set_progress(self, value):
        """0..1, or None when the amount is unknown."""
        if value is None:
            self._bar.setRange(0, 0)
        else:
            self._bar.setRange(0, 1000)
            self._bar.setValue(round(max(0.0, min(1.0, value)) * 1000))
        self._refresh()

    def set_outcome(self, outcome):
        if outcome not in motion.OUTCOMES:
            raise ValueError("Unknown outcome")
        self._busy = False
        self._outcome = outcome
        if outcome:
            self._bar.setRange(0, 1)
            self._bar.setValue(1)
        self._refresh()

    def _refresh(self):
        self._bar.setVisible(self._busy or bool(self._outcome))
        names = {"success": "Done", "error": "Failed", "cancelled": "Cancelled"}
        self.setAccessibleDescription("Working" if self._busy else names.get(self._outcome, ""))
        self.setProperty("outcome", self._outcome)
        self.style().unpolish(self)
        self.style().polish(self)
        self._place_bar()

    def _place_bar(self):
        margin = METRICS["radius_small"]
        self._bar.setGeometry(margin, self.height() - 3 - 3, max(0, self.width() - 2 * margin), 3)

    def resizeEvent(self, event):
        super().resizeEvent(event)
        self._place_bar()


class SearchExpand(QWidget):
    """A search button that opens into a field. Escape clears first, then collapses."""

    cleared = Signal()

    def __init__(self, parent=None, *, placeholder="Search", field_width=240, reduced_motion=False):
        super().__init__(parent)
        self._reduced = reduced_motion
        self._field_width = field_width
        self.button = QToolButton(self)
        self.button.setText(placeholder)
        self.button.setAccessibleName(placeholder)
        self.button.setCheckable(False)
        self.field = QLineEdit(self)
        self.field.setPlaceholderText(placeholder)
        self.field.setAccessibleName(placeholder)
        self.field.setMaximumWidth(0)
        self.field.setEnabled(False)
        self.field.setFocusPolicy(Qt.NoFocus)
        layout = QHBoxLayout(self)
        layout.setContentsMargins(0, 0, 0, 0)
        layout.addWidget(self.button)
        layout.addWidget(self.field)
        self.expanded = False
        self._anim = QVariantAnimation(self)
        self._anim.valueChanged.connect(lambda v: self.field.setMaximumWidth(int(v)))
        self.button.clicked.connect(lambda: self.collapse() if self.expanded else self.expand())
        self.field.installEventFilter(self)

    def _run(self, start, end):
        self._anim.stop()
        if self._reduced:
            self.field.setMaximumWidth(end)
            return
        self._anim.setDuration(motion.PRESS_DURATION_MS * 2)
        self._anim.setStartValue(start)
        self._anim.setEndValue(end)
        self._anim.start()

    def expand(self):
        if self.expanded:
            return
        self.expanded = True
        self.field.setEnabled(True)
        self.field.setFocusPolicy(Qt.StrongFocus)
        self._run(self.field.maximumWidth(), self._field_width)
        self.field.setFocus()

    def collapse(self):
        if not self.expanded:
            return
        self.expanded = False
        self.field.setFocusPolicy(Qt.NoFocus)
        self.field.setEnabled(False)
        self._run(self.field.maximumWidth(), 0)
        self.button.setFocus()

    def eventFilter(self, obj, event):
        from PySide6.QtCore import QEvent
        if obj is self.field and event.type() == QEvent.KeyPress and event.key() == Qt.Key_Escape:
            if self.field.text():
                self.field.clear()
                self.cleared.emit()
            else:
                self.collapse()
            return True
        if obj is self.field and event.type() == QEvent.FocusOut and self.expanded and not self.field.text():
            self.collapse()
        return super().eventFilter(obj, event)


class FavoriteButton(QAbstractButton):
    """A heart toggle. Set the checked state only after the favourite is really saved."""

    def __init__(self, parent=None, *, reduced_motion=False):
        super().__init__(parent)
        self._reduced = reduced_motion
        self._scale = 1.0
        self.setCheckable(True)
        self.setAccessibleName("Favourite")
        self.setFocusPolicy(Qt.StrongFocus)
        self.setMinimumSize(QSize(METRICS["size_control"], METRICS["size_control"]))
        self._pop = QVariantAnimation(self)
        self._pop.setKeyValueAt(0.0, 1.0)
        self._pop.setKeyValueAt(0.35, motion.SQUASH_STRETCH)
        self._pop.setKeyValueAt(1.0, 1.0)
        self._pop.setDuration(motion.PRESS_DURATION_MS * 3)
        self._pop.valueChanged.connect(self._set_scale)
        self.toggled.connect(self._on_toggled)

    @property
    def scale(self):
        return self._scale

    def _set_scale(self, value):
        self._scale = float(value)
        self.update()

    def _on_toggled(self, checked):
        if checked and not self._reduced:
            self._pop.start()
        else:
            self._pop.stop()
            self._scale = 1.0
        self.update()

    def sizeHint(self):
        return QSize(METRICS["size_control"], METRICS["size_control"])

    def paintEvent(self, event):
        painter = QPainter(self)
        painter.setRenderHint(QPainter.Antialiasing)
        w, h = self.width(), self.height()
        size = min(w, h) * 0.5 * self._scale
        cx, cy = w / 2, h / 2
        path = QPainterPath()
        path.moveTo(cx, cy + size * 0.8)
        path.cubicTo(cx - size * 1.3, cy, cx - size * 0.9, cy - size * 0.9, cx, cy - size * 0.35)
        path.cubicTo(cx + size * 0.9, cy - size * 0.9, cx + size * 1.3, cy, cx, cy + size * 0.8)
        colour = QColor("#f87171") if self.isChecked() else self.palette().color(self.palette().ColorRole.WindowText)
        painter.setPen(colour)
        painter.setBrush(colour if self.isChecked() else Qt.NoBrush)
        painter.drawPath(path)


class SkeletonHandoff(QWidget):
    """Shows a placeholder until `set_loaded(True)` is called after the data has arrived."""

    def __init__(self, skeleton, content, parent=None, *, reduced_motion=False):
        super().__init__(parent)
        self._reduced = reduced_motion
        self.skeleton = skeleton
        self.content = content
        self._stack = QStackedLayout(self)
        self._stack.setStackingMode(QStackedLayout.StackAll)
        self._stack.addWidget(content)
        self._stack.addWidget(skeleton)
        self.loaded = False
        self.skeleton.setAccessibleName("")
        self.content.setEnabled(False)
        self._effect = QGraphicsOpacityEffect(self.content)
        self._effect.setOpacity(0.0)
        self.content.setGraphicsEffect(self._effect)
        self._anim = QVariantAnimation(self)
        self._anim.valueChanged.connect(self._effect.setOpacity)
        self._anim.finished.connect(self._done)

    def set_loaded(self, loaded):
        self.loaded = bool(loaded)
        self.content.setEnabled(self.loaded)
        self._anim.stop()
        target = 1.0 if self.loaded else 0.0
        if self._reduced:
            self._effect.setOpacity(target)
            self._done()
            return
        self._anim.setDuration(motion.PRESS_DURATION_MS * 2)
        self._anim.setStartValue(self._effect.opacity())
        self._anim.setEndValue(target)
        self._anim.start()

    def _done(self):
        self.skeleton.setVisible(not self.loaded)
