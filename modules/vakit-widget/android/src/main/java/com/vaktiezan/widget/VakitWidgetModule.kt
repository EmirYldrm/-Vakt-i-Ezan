package com.vaktiezan.widget

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class VakitWidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("VakitWidget")

    Function("guncelle") { takvimJson: String ->
      appContext.reactContext?.let { VakitWidget.takvimiKaydet(it.applicationContext, takvimJson) }
      Unit
    }
  }
}
