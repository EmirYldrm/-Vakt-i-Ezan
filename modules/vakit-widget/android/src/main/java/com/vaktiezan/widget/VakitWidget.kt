package com.vaktiezan.widget

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject

/**
 * Sonraki vakte kalan süre, bir uygulama ikonu boyunda. Geri sayımı sistemin Chronometer'ı yürütür; uygulama çalışmaz, pil harcanmaz.
 * Vakit girince bir alarm widget'ı sıradaki vakte geçirir.
 */
class VakitWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = ciz(context)

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, secenekler: Bundle) = ciz(context)

  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      YENILE, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED, Intent.ACTION_MY_PACKAGE_REPLACED -> ciz(context)
      else -> super.onReceive(context, intent)
    }
  }

  override fun onDisabled(context: Context) {
    alarmYoneticisi(context).cancel(yenileNiyeti(context))
  }

  companion object {
    private const val YENILE = "com.vaktiezan.widget.YENILE"
    private const val KAYIT = "vakit_widget"

    fun takvimiKaydet(context: Context, json: String) {
      context.getSharedPreferences(KAYIT, Context.MODE_PRIVATE).edit().putString("takvim", json).apply()
      ciz(context)
    }

    private fun alarmYoneticisi(context: Context) = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

    private fun yenileNiyeti(context: Context): PendingIntent = PendingIntent.getBroadcast(
      context, 0, Intent(context, VakitWidget::class.java).setAction(YENILE),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    private fun siradaki(context: Context, simdi: Long): JSONObject? {
      val ham = context.getSharedPreferences(KAYIT, Context.MODE_PRIVATE).getString("takvim", null) ?: return null
      val liste = runCatching { JSONArray(ham) }.getOrNull() ?: return null
      for (i in 0 until liste.length()) {
        val v = liste.getJSONObject(i)
        if (v.getLong("an") > simdi) return v
      }
      return null
    }

    private fun ciz(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, VakitWidget::class.java))
      if (ids.isEmpty()) return

      val simdi = System.currentTimeMillis()
      val v = siradaki(context, simdi)
      for (id in ids) manager.updateAppWidget(id, gorunum(context, v, simdi, kare(manager.getAppWidgetOptions(id))))
      if (v != null) alarmKur(context, v.getLong("an") + 300)
    }

    /** Görünen karenin kenarı (dp): dar hücrede hücreye sığar, geniş hücrede ikon boyunu aşmaz */
    private fun kare(o: Bundle): Float {
      val en = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0)
      val boy = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0)
      if (en <= 0 || boy <= 0) return 60f
      return minOf(en, boy).coerceIn(48, 64).toFloat()
    }

    private fun gorunum(context: Context, v: JSONObject?, simdi: Long, kenar: Float): RemoteViews {
      val g = RemoteViews(context.packageName, R.layout.vakit_widget)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        g.setViewLayoutWidth(android.R.id.background, kenar, TypedValue.COMPLEX_UNIT_DIP)
        g.setViewLayoutHeight(android.R.id.background, kenar, TypedValue.COMPLEX_UNIT_DIP)
      }
      context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
        g.setOnClickPendingIntent(R.id.hucre, PendingIntent.getActivity(context, 1, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
      }

      if (v == null) {
        g.setTextViewText(R.id.baslik, context.getString(R.string.vakit_widget_ac))
        g.setViewVisibility(R.id.sayac, View.GONE)
        g.setViewVisibility(R.id.saat, View.GONE)
      } else {
        val an = v.getLong("an")
        val tema = v.optString("tema")
        val acikZemin = tema == "gunes" || tema == "ikindi"
        val yazi = if (acikZemin) 0xFF2B2118.toInt() else 0xFFFFF6E4.toInt()
        val soluk = if (acikZemin) 0xD92B2118.toInt() else 0xE0FFF6E4.toInt()
        g.setInt(android.R.id.background, "setBackgroundResource", when (tema) {
          "imsak" -> R.drawable.zemin_imsak
          "gunes" -> R.drawable.zemin_gunes
          "ogle" -> R.drawable.zemin_ogle
          "ikindi" -> R.drawable.zemin_ikindi
          "aksam" -> R.drawable.zemin_aksam
          else -> R.drawable.zemin_yatsi
        })
        g.setViewVisibility(R.id.sayac, View.VISIBLE)
        g.setViewVisibility(R.id.saat, View.VISIBLE)
        g.setTextViewText(R.id.baslik, v.getString("ad"))
        g.setTextViewText(R.id.saat, v.getString("saat"))
        g.setChronometerCountDown(R.id.sayac, true)
        g.setChronometer(R.id.sayac, SystemClock.elapsedRealtime() + (an - simdi), null, true)
        g.setTextColor(R.id.baslik, soluk)
        g.setTextColor(R.id.sayac, yazi)
        g.setTextColor(R.id.saat, soluk)
        g.setContentDescription(R.id.baslik, context.getString(R.string.vakit_widget_okunan, v.getString("ad"), v.getString("saat")))
      }
      return g
    }

    private fun alarmKur(context: Context, an: Long) {
      val am = alarmYoneticisi(context)
      val niyet = yenileNiyeti(context)
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()) {
        am.setExactAndAllowWhileIdle(AlarmManager.RTC, an, niyet)
      } else {
        am.setAndAllowWhileIdle(AlarmManager.RTC, an, niyet)
      }
    }
  }
}
