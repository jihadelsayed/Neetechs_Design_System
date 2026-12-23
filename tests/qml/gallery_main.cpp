// SPDX-License-Identifier: MIT
// Renders tests/design/Gallery.qml offscreen at a given size and writes a PNG.
// usage: design-gallery-test WIDTH HEIGHT dark|light|highContrast ltr|rtl OUT.png [fontScale] [performance|balanced|premium]
// Fails on any QML warning (binding loops, unresolved names) and on content that
// overflows horizontally (clipping check on the page's visible items).
#include <QGuiApplication>
#include <QTranslator>
#include <QQmlApplicationEngine>
#include <QQmlContext>
#include <QQuickWindow>
#include <QQuickItem>
#include <QQuickView>
#include <QImage>
#include <QIcon>
#include <QTimer>
#include <QFont>
#include <QDir>
#include <QtGlobal>
#include <cstdio>

namespace {
QtMessageHandler previous = nullptr;
int warnings = 0;
void handler(QtMsgType type, const QMessageLogContext &ctx, const QString &msg)
{
    if (type == QtWarningMsg || type == QtCriticalMsg || type == QtFatalMsg) {
        // Icon theme lookups are not part of this test.
        if (!msg.contains("icon", Qt::CaseInsensitive)) ++warnings;
    }
    if (previous) previous(type, ctx, msg);
}
// Items that are visible and wider than the page are clipped or overflow.
int overflowing(QQuickItem *item, qreal limit, int depth = 0)
{
    int count = 0;
    for (auto *child : item->childItems()) {
        if (!child->isVisible() || child->width() <= 0) continue;
        const auto topLeft = child->mapToItem(nullptr, QPointF(0, 0));
        // Text must never extend past the right edge of the window (or left edge in RTL).
        if (child->metaObject()->className() == QByteArray("QQuickText") && depth > 0
            && (topLeft.x() + child->width() > limit + 1 || topLeft.x() < -1)) {
            std::fprintf(stderr, "OVERFLOW: text item at x=%.0f width=%.0f limit=%.0f\n", topLeft.x(), child->width(), limit);
            ++count;
        }
        count += overflowing(child, limit, depth + 1);
    }
    return count;
}
}

int main(int argc, char **argv)
{
    if (argc < 6) return 2;
    qputenv("QT_QPA_PLATFORM", "offscreen");
    qputenv("QT_QUICK_BACKEND", "software");
    QGuiApplication app(argc, argv);
    QIcon::setThemeSearchPaths({QStringLiteral("/usr/share/icons")});
    QIcon::setThemeName(QStringLiteral("breeze"));
    previous = qInstallMessageHandler(handler);
    const int w = QString(argv[1]).toInt(), h = QString(argv[2]).toInt();
    const bool rtl = QString(argv[4]) == "rtl";
    const qreal fontScale = argc > 6 ? QString(argv[6]).toDouble() : 1.0;
    QFont f = app.font(); f.setPointSizeF(f.pointSizeF() * fontScale); app.setFont(f);
    if (rtl) app.setLayoutDirection(Qt::RightToLeft);
    QTranslator translator;
    const QString qm = qEnvironmentVariable("NEETECHS_GALLERY_QM");
    if (!qm.isEmpty()) {
        if (!translator.load(qm) || translator.translate("NPagination", "Next").isEmpty()) { std::fprintf(stderr, "translation failed\n"); return 7; }
        app.installTranslator(&translator);
    }
    QQuickView view;
    view.engine()->addImportPath(QStringLiteral(QML_IMPORT_DIR));
    view.engine()->rootContext()->setContextProperty("galleryScheme", QString::fromUtf8(argv[3]));
    view.engine()->rootContext()->setContextProperty("galleryDialog", argc > 8 && QString(argv[8]) == "dialog");
    view.engine()->rootContext()->setContextProperty("galleryDrawer", argc > 8 && QString(argv[8]) == "drawer");
    view.engine()->rootContext()->setContextProperty("galleryProfile", QString::fromUtf8(argc > 7 ? argv[7] : "balanced"));
    view.setResizeMode(QQuickView::SizeRootObjectToView);
    view.resize(w, h);
    view.setSource(QUrl::fromLocalFile(QDir(QStringLiteral(GALLERY_DIR)).filePath("Gallery.qml")));
    if (view.status() != QQuickView::Ready) { std::fprintf(stderr, "QML failed to load\n"); return 3; }
    view.show();
    int rc = 0;
    QTimer::singleShot(600, &app, [&] {
        const auto img = view.grabWindow();
        if (img.isNull() || !img.save(argv[5])) { std::fprintf(stderr, "grab failed\n"); rc = 4; }
        const int clipped = overflowing(view.rootObject(), w);
        if (clipped) rc = 5;
        if (warnings) { std::fprintf(stderr, "%d QML warnings\n", warnings); rc = 6; }
        QGuiApplication::exit(rc);
    });
    return app.exec();
}
