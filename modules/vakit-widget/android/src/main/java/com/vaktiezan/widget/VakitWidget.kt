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
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject

/**
 * Hangi vakte ne kadar kaldığı, bir uygulama ikonu boyunda: "Akşama 1:13".
 * Her dakika başında bir alarm yazıyı yeniler. Alarm telefonu uyandırmaz: ekran kapalıyken bekler, açılınca hemen gelir.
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
    private const val DAKIKA = 60_000L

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
        val v = liste.optJSONObject(i) ?: continue
        if (v.optLong("an") > simdi && v.has("ad")) return v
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
      if (v != null) alarmKur(context, simdi + (v.getLong("an") - simdi - 1) % DAKIKA + 1 + 20)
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
        g.setViewVisibility(R.id.kalan, View.GONE)
      } else {
        val dakika = ((v.getLong("an") - simdi + DAKIKA - 1) / DAKIKA).toInt()
        val sa = dakika / 60
        val dk = dakika % 60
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
        g.setViewVisibility(R.id.kalan, View.VISIBLE)
        g.setTextViewText(R.id.baslik, v.getString("ad"))
        g.setTextViewText(R.id.kalan, if (sa > 0) "$sa:${dk.toString().padStart(2, '0')}" else context.getString(R.string.vakit_widget_dakika, dk))
        g.setTextColor(R.id.baslik, soluk)
        g.setTextColor(R.id.kalan, yazi)
        g.setContentDescription(R.id.kalan, if (sa > 0) context.getString(R.string.vakit_widget_okunan, sa, dk) else context.getString(R.string.vakit_widget_okunan_dk, dk))
      }
      return g
    }

    private fun alarmKur(context: Context, an: Long) {
      val am = alarmYoneticisi(context)
      val niyet = yenileNiyeti(context)
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms()) {
        am.setExact(AlarmManager.RTC, an, niyet)
      } else {
        am.set(AlarmManager.RTC, an, niyet)
      }
    }
  }
}
