package br.com.reprogen.campo;
import android.app.*;
import android.os.*;
import android.content.*;
import android.net.Uri;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import android.util.Base64;
import android.print.*;
import java.io.*;
public class Main extends Activity {
  WebView web;
  ValueCallback<Uri[]> picker;
  String pending;
  public void onCreate(Bundle b) {
    super.onCreate(b);
    web=new WebView(this);
    setContentView(web);
    web.setOnApplyWindowInsetsListener((v,i)->{
      v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());
      return i.consumeSystemWindowInsets();
    });
    WebSettings s=web.getSettings();
    s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
    s.setAllowContentAccess(false);s.setAllowFileAccess(false);
    web.setWebViewClient(new WebViewClient(){
      public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
        Uri u=r.getUrl();
        if(r.hasGesture() && "https".equals(u.getScheme()) && "supabase.com".equals(u.getHost()))
          startActivity(new Intent(Intent.ACTION_VIEW,u));
        return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient(){
      public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb,FileChooserParams params){
        if(picker!=null)picker.onReceiveValue(null);
        picker=cb;
        startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),1);
        return true;
      }
      public boolean onJsPrompt(WebView v,String url,String message,String content,JsPromptResult result){
        if(message.equals("CLOSE_CAMPO")){result.confirm("");finish();return true;}
        if(message.equals("IMPRIMIR")){
          result.confirm("");
          ((PrintManager)getSystemService(PRINT_SERVICE)).print("Reprogen Campo",web.createPrintDocumentAdapter("Campo"),null);return true;
        }
        if(!message.startsWith("CAMPO:"))return false;
        pending=content;result.confirm("");
        startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE,message.substring(6)),2);
        return true;
      }
    });
    try(InputStream in=getAssets().open("index.html")){
      byte[] bytes=new byte[in.available()];new DataInputStream(in).readFully(bytes);
      web.loadDataWithBaseURL("https://campo.invalid/",new String(bytes,"UTF-8"),"text/html","UTF-8",null);
    } catch(IOException ex){Toast.makeText(this,"Erro ao abrir o Campo",1).show();}
  }
  public void onBackPressed(){web.evaluateJavascript("var d=document.querySelector('dialog[open]');if(d)d.close();else if(confirm('Sair do Campo?'))prompt('CLOSE_CAMPO','');",null);}
  public void onActivityResult(int req,int status,Intent data){
    super.onActivityResult(req,status,data);
    Uri u=status==RESULT_OK&&data!=null?data.getData():null;
    if(req==1&&picker!=null){picker.onReceiveValue(u==null?null:new Uri[]{u});picker=null;}
    if(req==2&&pending!=null){
      if(u!=null)try(OutputStream out=getContentResolver().openOutputStream(u)){
        out.write(Base64.decode(pending,0));out.flush();Toast.makeText(this,"Arquivo salvo",0).show();
      }catch(Exception e){Toast.makeText(this,"Falha ao salvar. Tente novamente.",1).show();}
      pending=null;
    }
  }
}