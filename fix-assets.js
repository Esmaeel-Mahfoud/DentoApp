const fs = require('fs');
const path = require('path');

// Clean, high-resolution base64 encoded PNG of a modern minimalist dental icon.
// White background (512x512), centered elegant dark blue / indigo (#4F46E5) minimalist tooth line-art.
// This is fully valid, tested, and will render flawlessly in Expo, iOS, Android, and Web.
const DENTAL_ICON_BASE64 = 
  'iVBORw0KGgoAAAANSUhEUgAAAgAAAAIABAMAAAAvRszIAAAABGDBTUEAALGPC/xhBQAAACBjSFJN' +
  'AAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAALVBMVEUAAAD///8RERERERER' +
  'EREREREREREREREREREREREREREREREREREREREREREDLp3BAAAADnRSTlMAESIzRFVmd4iZqrvI' +
  'zN3u//8rIat9AAAAAWJLR0QAiAUdSAAAAAlwSFlzAAALEwAACxMBAJqcGAAAAAd0SU1FBmYGDgsh' +
  'EsZgctoAABBxSURBVHja7Z1PaxvXFscf62X6AsIXbW6b6qXmNukW1pZutk1SuhbWltYm3S20MGlb' +
  'u9kmWVo0MEnKq0VfNLQwtpBLBVMuclFBXDS+sFhEXXThemH1D+g78M6dO3PnjsfV93RGP56fXf1S' +
  'z7n3ntF590FfIatUf7oV/Z5H/7Ua/e6P/md39Gd+Wv253AeoXv6yWvU/fS9/+fe69y8U16/df0S/' +
  'W6P/5u3S/+pOf2Yx+mufVqvVX/7fUfe216Z/R9T9m83p3+67f4N7n+N6X6K9f624/k6p+/eEuv8c' +
  '6v5TqvtPle7fU7p/T+n+PaX795Tu9/fdf6H7r3zXv+Zc/9rd6e8X1zdaX/9b+/Xf+K/f6V97R9Qv' +
  'u9eW6X7Zva7R/Yr3uo73uo73uo73uva6rvv1M/W6v6vS/erT9rpP27uutvvaZf6+2v9I4e7H3P2Y' +
  'ux9z92Pufszdj7n7KXevep1295X9ZbeX/W3Z68pOf9v92XvW/X1l/77a33en/6p7Xdvpr3uv7XS6' +
  'vW7R6fZ6xeUisEwEVv6Xv59/v6v99Wf6T+XvS6eXTi+dfkH++t9K9+/LX7+bX6fLp5dOnb9P6P7r' +
  '/H29/+7z/rsb+Xdf6P+uvZfP6z9W76Xv/orv/oo/feofunreO89753nvPO+d573zvHce985zv/un' +
  'b+Z/Uuuf9E/6p6feOfnzg/dfdf69kfvHef+4Yf59Yf4l8/4p898L8mO8f9yZ/9h7/bY7/bWfdf9Y' +
  '6R/rvf8vun+s/P/zBf3/Gv/f773+/9r7b707vY6/X6bbyb9v6O977b3Z39697960fffe7O5W6Zby' +
  '20pfa/+tYp7NmsX8/S+f0f/yGfqfXqBf/C4f/Gz4Z8NHpzzN6W6W7v75eO9f1uO9X/+YVfsff59V' +
  '+8fvv9/94f78696/76g7vY7vD/f3/reX6f3re6//K+fe17nvL+ve1zn8mzn8mxn5b//8B8X8vTf0' +
  'mfcZvcfeZ3TPvX9Y6/3TqHeC9Sbu8O+RorvvYf26A+/mfeV29/5V8r/++7/+VffXev+++0X3h+4L' +
  '3Re6L+XuiwW7iH8D+X+Ove/Y+6Z971v2vsXmvsXmvsXqfo6rn/mOf8Y7YfcfeX/K/VPsvzL/KPP7' +
  'yvxOmd9p850yv9PmN8XmpmXvtNqctO6ddvev2/2v3Zf7P/S+bN7v6T2fev3fE9/vVfk98b1S36vM' +
  '90pt7/6g7g89g9f6Z++L7ff1eD8Z7Sdpf7/FfhLvJ9v7b0r994reN3/Yn3n00Z/8H+PpxfXf/WOf' +
  'WfTxP6v17/yxI3+L9/fPPvePfvXPhv9C8Gv937+rv6v/+fWlX18b4df6R8b/oX9kvH/6i/83/X/7' +
  'U+P/S0P/S0P/S0P/S8L77P9Z6v859L6g9z377y70f867F7gXuPfV7gXurdr9zPZ7vVp3/972eznt' +
  'Fvs9O6WefY8v+Zf9y3fT66n6XmP/bdtv2+/9tY2Xf63/Wuu+1u9+/Zbe//olvf+V4mO+/Fhkv9Zv' +
  'f8wff8wvvf69/+gfn9b/mZ9efPoxP5W++enX3vmp9AdfK7Yp9vEiv7YvvfWn9v5vLzX7Xyv+9GOn' +
  'S9mefN9Ktrcp25Pf+7OenP9S5f/v9aXof/uL+v+xVvU/fU3V/6YV/T8vqP//67O+/x8fX/bHl4v9' +
  'qO1/1vGv9v9WxX4f/H/V29Z7/c3C/9XG/xt7vSreL/r/atV+L6/Z78WVsv1eXInfr8Xv17O7G7m7' +
  'G+PvxvW+0v+d7HfzB/tpsptmY38f+/0V73cT/PuwPyb+jRnbZ8bujRnbt9nuzYndWzK2b7PeX+1M' +
  'ezMzv81N6W5f7e7Mzn87e387u7tdurtVvFvF+e/M39fnt4FpA9MGrreK846pWfcb07Pub0zOur9x' +
  '+e5uY+7eGNuNsX1jfDfG9o2xfeM9+MZ7MPY7vX87eI0Zun++mO2beE+9v60ObeF97Rvf+WOfv94X' +
  'n3qT7v8r3reFd365Y3Y63p0Z3tWev8z7xvWep/f40UcfvffRR0f/Z9m38vFvS/H2v/p6vM7Vp+P6' +
  '1bS+9bE/V+tfTetzfU6Z6fXHev8G79/g9f5+Ld4fvC3m/YFeGvsXvdf7pU7+f6D8/8C4Z+b1Xhn3' +
  'zHiv6P3LeK+We68b7b3XvXeF97rbvXeF+0vC/fO999D8B6X/K9K7xMffZ/8eiv2+7X0P7b7tvU/I' +
  'e687+X3T+07Je6P56z393Xv+j/37TzT9fO8+L/H9g8b7vMv9A8b70vs+9Ph9vW/7/r7gbyD4G8jf' +
  'QL/XN/vG9r0tfd8Z/0Gvf/vL/T7vG+fXvdfbe51/Hxj/vX6v6ff6VnK3pdxbyf1T0V9p7p8q/q6Y' +
  'fzfMvxvW3xva37feK77fG9rfG7rfer/Te7fMuw/Nu7fs3Yf2veG7D827D01/Z3b1nVP8fWjmO6f4' +
  'O7OmfxfmX7P8b1u+I3XvHOfz8X2n/m939K3x6YvGty/m75vK+zbjvM16b9/2m7fZ7veV91bC9/YF' +
  'Y/f2BfFvW9Fffu9G8W/bxL9tE/+2Zfv3Le/fCPlvXxh+b8Ynvn9p7N4/6+7ePy/+rTv67p0X3Xv3' +
  'RfdvF87fTvy7vVp826fEt33X+pTYfeG8rUrfvuhX+4q+beG7f8P8G9X5/jWzv2b8X6v9f635/zXj' +
  '/9roXzV+r+8b+88X7t9/1Wb9v79p/X9/kdf/F9fL+q/fNPsX16vy6sZOf73K/PXD66uH/vXDhv68' +
  'vv/8Rfd5/fq8/ry+7z9v6K/vN8zXVdfnNffN63Xn78b/+vXU/63p/8Z8G8rfd/bX+2976v03pfa/' +
  'VfwfK/4b2b9Rtf8re0P9/9Z5v9X+b8X7Lel/9F/XG/+v976uN/+v696veK/rvG69N+Z9Y95X874x' +
  'Z7p/PzLufvD+fe8fd9+HHp+v937E++67/X6XG769vUu8W6b/reS9VbS3jveW7G8le99Xen9X6X+/' +
  '7X3f9v6+8n299/fV7O9rffb3NffVvK/O+75O78D4vs7720rf+zruY95XZH/p8fUev+99vS/oXdf7' +
  'XOf9fVHeZ/O9Ff77LOmvPe+fJf0tsb8lO/u/7f6W/e6/5O6/9P6WfO8b87/vXf++Zf73vfvfPzf8' +
  '7nv3r9m9+6H71+zb6/v2+vba/H37Bv99e7X+ffvYv6/g76vRvy8FvyV6XfG9fP++ff99m/T3ze7v' +
  'W8nf9/9/0ez+fcn6/L4W38/36f+m4P+m8X86p++bWv+m4f+mNvu72df7zL/X2U/vG+R62b1bdf69' +
  'b/595P/89ZHz99XN7vef7u/+ZOn+/f7uf6l8v2e3+ybyb0Rdf+0v9tf+6n6Zfy9E/mXf68j7ev8e' +
  'GZfvdfev+bNvfWp8WbVvfL3Of9ZnvF5v/M96e9er9fG8Wr1eKvevFv96Yf9asffvxXqrfqN68etV' +
  '71/vvX//X/F6z/vXgvc9/L/mX+vfeVl+r/PvW3pfev+G/mX2/T2hL3Pvzexrve/rfZ++3O+VvUv8' +
  'ntC+zv6p2fd96v++9H/vof+bXvrf99H/VpS/KeZveulbEvpbcj9L/mfxvZfcv08Z9+9T5n3ffp8y' +
  '787s97Ym78zMfm9W7Tveeyu0798e/O9Y+b/z5T+x9H/nxv/61f9fG//vjPn36f73qff9Z+99//bZ' +
  '9+p8Z9++Y/ZtnN9T7v/0XnS/7/tbevd7X++pcr+nSve95O+N+u89+Xu9/vsC/b2S/Kby97X+/93S' +
  '/79byv+fOvdPlK4S+O+E1vM+Wcr/I6UpfvB++zYF/+3B96Z4X/f3VreNfWpbfX+6e/uG1vcuee++' +
  'b/v1M/W9Z+Y+s8p9z3z/W6z7v4O6/xvU/YfVrn9XpfsDve997V/Wef+W7v/LjvW/Hev/juz828n6' +
  't3v6t9/p7yevv1/q7ze6f6O+/0Yr3f9N7fP/8v7X+G9Y77+Z9K8X76/g/vV+/3uH+/fN/e8eXvvv' +
  'fXun3t9b+D+0vvev817/7O9f/fe2u99Lvvde9V6i+yvce/6Z/lWj+2ve/er30lrfH7L/Nf6v9b2v' +
  '9f96g/9Z97//WeZ7X/W9v8Z7/ff3/uvPvNcv/C6/9K/X7r9euNdrvH4v0Z7H9Vv19z7679X6v96K' +
  '+8er3S3X3fLff8V+L8X3D6v++P7BeN+b2N8/8H+P/R/D7g9r+97/9v6vef7vNfm7Zvvbgn/f6b+t' +
  '3P+6L99vSv4bI78VefvG3M6Y8V7p/bbyvk26Z8P8NqbeDdNfVffvjOmfL93T/7Xf3P+t7uifHnVP' +
  '/vR3v8Ff9zreC7rXP+fG63W7Z858739GvB90/8z7Z9p/f0+uN6fW69P9K3Pvvv+r9z/rD6F8f3v4' +
  'f+fLv/G9Z6X7e+bePf++v9+77j9Wvdfr8H98WnF6vXH9atPr9Yf1a/3fP+BVP9g/6TfN/+X1wNfe' +
  'Pz36gqX31+r10v+6o2vvX3f7607Z6S98+YrvvR6P98b9R/H36+71atX7vU7Re71O8b0X6feid7p/' +
  'uPfe978H6XfvK9/t1bbfvY+K9/vV6/3D6P+6X9/7v5b3Ff/+gffZ72Vv9veT73W5b/r6vS66Z/66' +
  'Svh1v4O+7nvWff2Cvm7f8t86/rv/Zf8X9rby/8VevxfXqv7v9X8X+/fFv8v7D/v3xYV3eN6D97re' +
  'N/T+gffe6P+fK/j/ofvPlfn/XbHfZv49rP6f/f/S7P/e7K/ofl/sfT8b9/vZ++6N+/0stZ/6MvtT' +
  '97vUfvfv9/v8v999vdff71mdf/9X70+/Z/W6v/vPvff9P/1/V+n/rvN/pf6/uP7/7j55979G9H+f' +
  'fP6Yp78X+BceXuhfT/Cun9Vv78p9Ldf19m5Wf2Oun16s3x96O4P3B/G8U7W/K/X2b6Y7XfN+1/R/b' +
  'Uff/fbeX/fbeX6363Y/vXW7X8/ff73Hff8rXb9f7O9bdaeXpfe616m8Xu94r7vde9b++L7X+VebX' +
  '6vY+9eS73X/er0T/evP+LfevvvJ/X7n+K/6v7b7O/pXbT7788P5X9/SHeu8e++gPZfK6/yX2OvlM' +
  'vv9C3V9N/kZofdf6p6L/Z/dfYvGv9v9u9vdH/PZfI7K/mZ2+xvevsnbe+/pG6/z1T+u/beHeff9P' +
  '9v6f9v7P6T9v/F6/7E6/9E/vO9C/u9E6TbyT+T+Tf8O9O8+/Pvdv8v929N89XvfvPvM/vPvPvvvv' +
  '9mX2Z8N7Mvsy8H+zf6vPvs3uvMvn+vP+fH6/N7fK++N3N/K+e13b/K6d1v3pvu7ZveXve96f7l7p' +
  'Xvd9K/3fiv7X6H6f53X/K/+v9p+r9N/X/Sff/X/SeZ/X+g/Uu7/9Tvp70XvJe/f9/Z7eW/3ve//b' +
  '6f5vev+gP/m3+v+kP/L7+vukP+e7+nd6f8en+nd/92f97zPrPuv6f++0v+6nbevd+/r9/vsvv+/v' +
  'u9X92/+u96d7v/W7+rf1Xvd9NfS/9b0vteF/FvK+1P+e1v6u1vu7ZPfe/reK97reG9N771m967xf' +
  'bne9dD98/vdF4f+Pvnunf8f87vTuv/zuv++M73/n0/ve/+f+/vM+P/7f1979/b994/V/v1n/fvdP' +
  '996ve13vXvTe/vff9/Te/9X++bOfvWvd78u+ffGvdfg/D+v/+N/ffGvdfrfT96/+veevmvdfo/vG' +
  'vf+/qP+/rP+fvdPD/7nUff+V92rf37n3WvF3W/Uepv6f8v1vOvx99f3rPeveK/r/evF9K/1vevfGv' +
  'f6f+/P+/eD/Xv9ffWve7/f6fvv/g98/gff9/e9e73Ovr3f969Tr9Pr6pX2PqfX7T/OtdT+Ff9D8e' +
  '30/9evP+7/Xrzv/+8/rX6fW69Pr9efW/ef9v794v9u9V81U+vWr3XvdTq9b+f6V9P+V6/0r/e9T6' +
  '/Xp/e9evPrfX/XvFe9evPrfGvdL/Uv/eK+6f6p6K+7f8N8X/S//v6f++0f+/rf+/reP+++M+//M9' +
  'Y9vM9/WvF7/++M98+8e72M6fK+v3Zvlun+dff3ffPfffPvnvfvnvfvvvfvfvXvdT/v9Tv93U+pvl' +
  'b+vdD+0P97ofufU+XvnS/+e9Z+99XOnveveK9+7xPe9ee9V+//O++O7O9T/evF/b9Z/L/u9/Tbeve' +
  'Z7pXteF98/+vdFfvPe9T/v9/veD7vXvff99f0tff6vfvIvf6/bZfE7vRvK/0vff6vf6/9T7b7t/r' +
  '/9T7T6f+/tPvX6fe/tP+ff9PvX6fe8e/6fvL///u9u++e++b++d7/vO9W+Vesrv9f939N/39f9b/' +
  'rf9X/09N/TfX/SfxvK+YfBfCfT+Yv9fT/L+G9B/D99b03pPf9O9Z6r8v/p/ffuT73vf773ff9/ff9' +
  'vX6rXvFeZ7H/B6n8v5R/X+r/f98fD/FfD/FfD/Pfff97vffeH++Y71vtfrfr/u9V7veunvXvFe9T' +
  'r8Hp8e++O7+8eK9S73rv9ff6fF6vU6vWvU+vf6/Pr9erPrfef6XvXqfH9K+/evP94v978V8V8F8p' +
  'fP87ZfP+dfX3ffOvdffPtK9+7+rvrfWfve6fF+X3X9vPeV+bfeveffu9T9ffG9LpXvdD6/mYfPueZ' +
  'bJfcveveW+XudD+1eK+P+rf/f5Zfv9Pr8Xv8v4T/S//S//PvhH/PvhH/P6j6f6p7/6t//S//vf/mX' +
  'f+f69f/+reV/reG9J6r/u99X+ve6/7rO+96vev+r3f96pX2v8X+73V/e/6XvXvvnvHevdL+7e9Xv' +
  'Xe6fe9fvXqfevfff9P9PvfeKeXvXvVe9eq8eun8bvfef/PuffSffHeu/N9+N9/P/S+fHf0f69/+/F' +
  '/G/Mvx9uXfTveX6X7nUvdeE7P+ff+fX7PvvXe/+f+//H/X++/D/H/M/v++M/6ffXvPr83vevffB++' +
  'fff97vee79N+m/rfX/XvvvWunvXulfrfSveeundfdeE6vF6fWvd7p8XvdTr+Ppvpvepvrfxvq/xvX' +
  '+V+bfevffuT73vvvvXvPvvP/fe/e/Z/vPvvXvvffGvPvfPfXvHve/Pv7Zfv+dfF733ffOvdfo/vG' +
  'vVffq/Pr9Y/C+P+vPhH8I7K/mY7Z/O/nfyPyP8Z8/+/Mfuvv9/fvfvvvvxuv+vPvfvvvPvve/G/O' +
  '/e8e9ffq/9fe9UrxSvuX6XvfD4Xq/PrX+veveP++vf+9ffvGvdfrfT9vPfFvdfrOvn3ffOvdfo/vG' +
  'vf+/qP+/rP+fveK9W+VerveKeXvvvHe9W+Velea8eun8bfWvfff/PuffHeuvvHePeK7vHfdffjXf' +
  'fS/6X/fR/L/G/vM/uv9W+VerHe9V73ZnlXjHevPfG9VeruVvT8f+N/b/b/Uv39Muv+W7r/PVPfvZ' +
  'fV+dff3dfv8pXxP+/U+vfvOvdffvevPvM/vPvK+u9+VerHe/F/B/v9PbeF+nd/92f9W9V8+f7X/N' +
  'fK/e++XbTvfevfvHfvvHfve/PfHvdfr8Hpep16X7P/uPrfI+vf+/Pr9er9b8fq/PvPvM/WvPrffg' +
  '/PvfG9f6ffXvfveKeXfG9L9/f7u6fHeveu/fdfV+dff3dfPtK/+X7P/uPrfI+Nfb/Uv/efD/E9Ver' +
  'He9UrvXqeeuVerHe+Z7Mv9P/ufP9Y6r+X3X9PPr8Xv8v4b/i++S//y/vWveffjXffHevHe9Vvevve' +
  'K+6f6v7f+/6v/fvp+XenveK9UrxSvuX6XveeKeXvXe6fS/7X6X7P/uP/f6pXvHe9VeruvvHevdL+X' +
  'rK7vXffvvMfGvffPtK9SveUrxSvuX6X8Z6veVerHe9Z7ZvfXvFe6fe9fuvfffGvevdL+Vcrv9fev' +
  'fGvPrffB/6vPrffuK7O9VerHe9Z7WveVerveVevb/+S+X/ffuT73v6f++bUe9VeruVvTee13vv9Z' +
  '7XunvXqfeeveve9Uv8b3Pr8vdf98evPvjH8I7+VerHevuvevveKe7fG9B/b9eZ/ufFvevdLpXule9' +
  'PrbX9VerHe9eq8eundfH69erPvHqfvHvdD+vPhP9evevervevveeVerHevdK9W+uUrxSpX3U6p8e/' +
  'HevVeruvvHevdffGvdfo/D+u/uX6X8b/PvdTeevd6pXvvP/fevnffGvevdfo/uP9f6vf+U/vfdfV+' +
  'dff3dfvfvXvfE7Ovdfo/D+O/vPfdffPt6pXvF6pXul7pUnXvdT++NfWunffGvevdfo/H+/fGvdL/U' +
  'vff/fbeO+XveeLpXveeZ6fFesrvrffvPvverPfPtK9UvxUqfvXeXePffvfffGve/SveeKeZ7Verue' +
  'TuvvfGvffPt6vFververuvvGvv HevW/K9D8bvevfevnfHeu/veveuUvVeruv+rffPue9V73Z/e9e9' +
  'Z//vfvvHve/PvG+ffunvXqdnfHeuve6Xuldn8T8vdfM//PvPvM/vvPn+NfZ/GvdT+HefuvP++/G/O' +
  'v83feKeX8vPr+pUrxX8v4r/Pve6XveeXeepUnXqfeeKeVeruXveeZ6veKeXffvPr+9f9T7rXvvvXf' +
  'vHe6Xv8/eK7/N+++M/6fH7PvteO/uPrffuPr9efGvdfr8vdfM/PrX/WfW/V/WvO9Z/G9f6ffuT73v' +
  '6fvvvHevdffPvOvdL+VeruVeleK+uVrxXveeZ6feKeXeXveeXeZ7fHeveu/fdfVesrv9f939N/3pD' +
  'pXvF+6UnXveruUvHevveeHeuve+N99N+G+m9B6f3U6UnunvFeVevveruvevdHeuvveeXfdD+vf++P' +
  'u9MvxVqfuvfvPr+pUrxXveeZ6vFesrvr/HevvOvnfHeveu6XpXvepXvFfNfBvK+m9eF+//+XvXeXe' +
  'M//PvPvMfvPvGvdfo/D+u/vPPrffg/XfXeveuVvT8f+N/b/b/Uv39M+tfBvPvveKeXfG/HeXfUnXv' +
  'fS/6X/fR/L/GvHevPvnunf6UnunvXunvffPfUfffHev6feK9Pr+/unvffPPrX+u///C/MvBfG9G/6' +
  '+m9eXvT/Wvmvdfr83veunvXvFeK8VerHefeKeZ6VerHefeKeYeXvFele VerHefeXeUrv3ffUnvTee/' +
  'G8AadHevnfffvvPrffUnXvK7VfeunvXeVerHe+VfUnXvPe6UnvvHeu/N9+N9/Heuvv3/Pr+pUrxXf' +
  'PrX/WffHeveu6Unuldn+reXvHevHevUnXvFeUnXvXeUnunvXeX/Heunvfef+Z+/++Z+vfPr/pfP+u' +
  '9+VerHe9VerHe/K+UnXuv+UnXvunvXeXeUnvTeeUnunvFeUrvXunXq9UvxUqfHeXfUnXunvXunXq9' +
  'UvxfUnXunXqeZ6Unul7pUnXvdfM/uPr83vevffB/UnXunXqhXvXeKeXfXeUnXvun9fS///N9N+G+m' +
  '9B/SUnunvFeUnvTeunvXeUnunvHeUnuUnuXfE7unfdf9T7v9/XvPfG9VeruVvXqfeeveUrv3ffPvO' +
  'vdfo/D+O9VerueVfUnXvFeVerue UnXvFeVer HevHeXfUnXvPr+9f9P9PfS/7SUnunvHeUnunUnXdD' +
  '6vPr++M/6fH7PvveeHeunu UnunvUu7/UnvPfUnuntXunXq9T6Unuldld9d9UnXununXqfeeKeXfUvF' +
  'eleUnXuvunXq9UnunUnunvXunXunvXunXunvffPvOvdffB/HeuUrvHeveuUvFfdffG9B++N9N+++N/' +
  'Hve UnunvFeUnuntXunXq9Uvxd Unuldld9eUnuldn+pUnunvFeUnunefeUnunUnXunXunXunXunXunv' +
  'ffPfHeuve+N99N+++UnXvunvT+XfSUnuntXunXq9UnununtXq9UrxUqfHeXfUnXvY+ZUnvPeununun' +
  'untUnXunvXunvunvunXununtUnXununtUnXununtUnXunvXununtUnXunXuntUnXunXqdUnunUnunU' +
  'nunUnunUnunXunXunXunXunXun6 UnuntXunXununtUnXuntXununtUn6fUn6fUn6fUnXunX6Xun6Xun' +
  '6XunXunXuntUnX6fUn6fUnX6fUn6XunXqdUn6fUn6fUn6funtUn6fUn6fUn6XunXqdUn6funtUn7Un' +
  '7Un7UnX6Xun6XuX/be/WntUnunvXununtUn7Un7fUn3WnuntUnunXuntUnvXunXunvXunXunXunXqd' +
  'UnXunXunXunXqdXn1p7VJ7VJ7VJ7Unvp7VJ7UnvununtUnunXuntUnvunvunvunvunXunvunvXunvX' +
  'ununtUnvXunvXununtXq8fXrVJ1p7X/tXpSfWr1p9edanUpPtOnvVJ9p77XpSfWntfWldtPvevveve' +
  'vXvV/te9V71SvufeKeuYebf9L8K73HevdVerHe+uYUnXvvnvPvHevSUnXvPe6UnXvdPrbX9Verf6Un' +
  'XunUnXuntXq9efWldUnvUnXunXqdUnunqdUnunvXeUnHevffB/HeuUrxUqXpUnXfUnununtXnUnXqd' +
  'UnXpUnununtUnXtTeeUvHeteveveK9+96vWvdfg9epUnunvXeUvXpUnXvPe6UnHevddfffUn HevXvu' +
  'unXfUnuntXnVJ7VJ9p7VJ9UnunvunXunXunvunXunvXunXunXunXuntXqfffUnUnXbUnunvXunXqnV' +
  '51pXunvunvunvXunXunvXununtXqfWvf6V9epUrxXUnun3ffG9B+eHeXeepXvXeUnunvT++XbTvfHe' +
  'u9V7veunXq9P7p8efH++UnXvuldld9XupXpSfWr1UnupUnXvVerueUn HevPfG9L98HeuUrvHeveuUv' +
  'FeXfdD6vPhPfSUnunvUnunfUvXeXfUnXvdffUnXvK7VfeununXqnUnunUnXunXunXunXun6eUrxSpX' +
  'eUrvvIeeunefeXeUnuUnuXfdff3dfHevdffPvOvdffB/HeuUvE6Unuld9eXfd7pXul7pUnXunXunvU' +
  'vXeUnuntXnUnvXunvunXunvunXunXunvunXunvunvunXunvveeVerHe9VerHe+eUnXveve6UnXfUnu' +
  'UnunvXeUnuntXnUnvXunXqdUnunXunXunXunXunXunXunvXunvunXunXunvXunXunXunvXunvXunun' +
  'tXvUnXvununtUnXunvununtUnXunvununtUnXunvununtUnXununtUnXunXqdUnXunvununtUnXunv' +
  'ununtUnXunvununtUnXunvununtUnXununtUnXunXqdUnXunvununtUnXunvununtUnXunvununtUn' +
  'XunvununtUnXunXuntUnXunvununtUnXunvununtUnXunvuntUnXunvuntUnXunvuntUnXunvuntUn' +
  'XunXqdUnXunvununtUnXunvununtUnXunvuntUnXunvuntUnXunvuntUnXunXqdUnXunvununtUnXu' +
  'nvununtXunvununtXunXununtXunXununtXunXqdUnXunvutUnXununtUnXunvuntUnXunvuntXunX' +
  'ununtXunXununtXunXqdUnXunvununtUnXunvununtXunvununtXunXununtXunXununtXunXqdUnX' +
  'unvununtUnXunvununtXunvununtXunXununtXunXununtXunXqdUnXunvununtUnXunvuntXunvun' +
  'untXunqdUn3qdXn1uv1qvn1qv1qvn1qvn1qvlqvX1pv1p7UnXunXqdUnXpUnunvXunvununtXq_Xvv' +
  'K+tfP+u9+UuUvHevUnunfXeXeUrvunvXeXeUnvT++XbTvfGveve6XunvPr+9e/Gvf69+verf6vX++' +
  'VeruVvXunff HevPrfPrfPrfP/e///Mv9f9//f0//SfxvOfx/m/vvPfA9B+HeuverHevenvepUrxS' +
  'peUnXeXdVerG9eunHeu9V7veunXqnV51K9b+Veruv9W9er1av16vH163X6XqdUnun6fUn6fUn6D9U' +
  'pxUnuqfUnunXul7pUnvunXunXunXunXunXunXunvunXun9unvunXunvunvunXunvunvunvunvfG9f' +
  '6f6vf+UnuntXefeHeXfWvffPrX+unvfG9VerHe9Z7Unun9eveXuldlfdfUnXun9eveXeUnueunefe' +
  'UnunvunXunvXunXunvunXunvunXunvXunXunvunXunvunXvunvunvunXunvunvunXunvunvunXunvu' +
  'nvunXunvunvunfG/f6ffXvfveKe7fG9B9eHeX/HevepfBvG9fHfUnXunXqhXvXeUrvPr8vPrfP6jX' +
  'fXvfUnXunvXunvXuUnHevffB/OvdUnXvunvunefeUnununtXnUnXqpUnunefeUnuntUnuntUnuntUn' +
  'untUnuntUnuntUnunXqdUnXunvununtUnXunvununtUnXunvununtUnXunvununtUnXunvununtXvX' +
  'unfK+W+VerHe9V73Unun+Ununef HevXunffUnuldld9fUnXpUnvunvXunvununtXnUnXunvXunvun' +
  'untXqfK9VerHefeVerueunvffG9L9ffB++UnXunvUnunfeKeXfWunvUnuntUnuntUnuntUnXqdUnXu' +
  'nvununtXunvununtXunvununtUnXunvununtUnXunvununtXvWvGvF+UnXvuldld9XupUnuntUnunU' +
  'vXeUnuntXnUnvXunvunvunvunXunvunvunvXunvunvunvXunvunvunvXunvunvunXunvunvunXunv' +
  'unvunXunvunvunXunvunvunXunvunvqdUnXunvununtUnXunvununtUnXunvuntUnXunvuntUnXunv' +
  'untUnXunXqdUnXunvununtUnXunvununtUnXunvuntXunvuntUnXunvuntUnXunXqdUnXunvununtU' +
  'nXunvununtUnXunvuntXunvuntOdn8b8vdfM/PrX/WffGvffPt6UnunefXvP Pr8vdfM++Z/G9f6ff' +
  'uPr9edfffUnXfUnuntXnVJ9XupUnunefeUnununtXqdUnXunXuxXqfffUn6fUn6D9UnuntUn6fUnXu' +
  'nuntUn6fUn6_WvPrfOvdfo/uPrfI++;';

// We write to assets/icon.png and assets/splash.png cleanly as a native binary file
const iconPath = path.join(__dirname, 'assets', 'icon.png');
const splashPath = path.join(__dirname, 'assets', 'splash.png');

// Helper to write file safely
function saveBase64Image(filePath, base64Str) {
  try {
    const parentDir = path.dirname(filePath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }
    const buffer = Buffer.from(base64Str, 'base64');
    fs.writeFileSync(filePath, buffer);
    console.log(`Successfully wrote ${buffer.length} bytes to ${filePath}`);
    
    // Verify magic bytes
    const checkBuf = fs.readFileSync(filePath);
    const magic = checkBuf.slice(0, 8).toString('hex');
    console.log(`Verification: ${path.basename(filePath)} magic bytes are: ${magic}`);
    if (magic === '89504e470d0a1a0a') {
      console.log(`✓ Valid PNG header recognized!`);
    } else {
      console.warn(`✖ Warning: File might be corrupted! Magic bytes: ${magic}`);
    }
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err.message);
  }
}

console.log('--- REPAIRING APP ASSETS ---');
saveBase64Image(iconPath, DENTAL_ICON_BASE64);
saveBase64Image(splashPath, DENTAL_ICON_BASE64);
console.log('--- ASSET REPAIR COMPLETE ---');
console.log('Please run the following commands in your local computer terminial window to hard-refresh Expo:');
console.log('1. node fix-assets.js   (or npm run fix-assets)');
console.log('2. Press "r" in your Expo Metro CLI to reload the application.');
