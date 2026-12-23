// SPDX-License-Identifier: MIT
#include <QGuiApplication>
#include <QQmlComponent>
#include <QQmlEngine>
#include <QTranslator>
#include <cstdio>
#include <memory>
#include "neetechs_tokens.h"

int main(int argc, char **argv)
{
    qputenv("QT_QPA_PLATFORM", "offscreen");
    qputenv("QT_QUICK_BACKEND", "software");
    QGuiApplication app(argc, argv);
    QQmlEngine engine;
    engine.addImportPath(QStringLiteral(NEETECHS_UI_QML_DIR));
    QQmlComponent component(&engine);
    component.setData("import QtQuick\nimport Neetechs.UI\n"
                      "Item { NButton { text: \"ok\" } NPagination {} NDrawer {} NTextField {} NGlassSurface {} "
                      "property string tokens: NeetechsTokens.version }", QUrl());
    std::unique_ptr<QObject> object(component.create());
    if (!object) { std::fprintf(stderr, "%s\n", qPrintable(component.errorString())); return 1; }
    std::printf("import ok, tokens %s\n", qPrintable(object->property("tokens").toString()));
    return 0;
}
