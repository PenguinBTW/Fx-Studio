# Repeating perspective segment: broad close pilasters, then a compressed skyline on smaller floor heights.
for m in range(2):
    city=Model('avenue'+str(m))
    for sign in [-1,1]:
        city.box((sign*8.5,-.12,0),(3.2,.51,25),MORTAR)
        city.box((sign*6.92,.153,0),(.18,.11,25),STONE)
        for j in range(3):
            z=-8.333+8.333*j
            h=R.choice([16,21,29,32,42])
            x=sign*13
            city.box((x,h/2,z),(7,h,8.18),STONE if (m+j)%3==0 else MORTAR)
            for side in [-1,1]:
                city.box((sign*9.4,h/2,z+side*3.89),(.51,h,.38),BLACK)
                city.box((sign*9.03,2.3,z+side*3.68),(.87,4.7,.86),MORTAR)
            for k in range(5):
                Z=z+(k-2)*1.46
                city.box((sign*9.49,h/2,Z),(.22,h,1.12),BLACK)
                for i in range(2,int(h/2.3)):
                    if R.random()<.48:continue
                    city.box((sign*9.34,i*2.3+.62,Z),(.06,1.15,.84),LAMP if R.random()<.53 else STONE)
                city.box((sign*9.25,2.2,Z),(.08,3.6,1.31),LAMP if j==m else BLACK)
                city.box((sign*9.16,2.2,Z),(.08,3.6,.087),BLACK)
            for y in [4.4,4.8,9.63,h-1,h]:
                city.box((sign*9.22,y,z),(.82,.29,8.31),MORTAR)
            if j==m:
                city.box((sign*8.62,7.86,z-2.6),(1.5,6.4,.28),BLACK)
                for k in range(9):
                    city.box((sign*8.6,5.25+.65*k,z-2.6),(1.39,.38,.29),TAIL if k%3 else STONE)
                for side in [-1,1]:
                    city.box((sign*8.6,5.26,z+side*3),(1.34,.56,1.4),BLACK)
            for i in range(2):
                H=R.uniform(33,74)
                X=sign*(20+R.random()*9)
                city.box((X,H/2,z+i*4),(5,H,4),MORTAR)
                city.box((X,H,z+i*4),(2,7,1.8),BLACK)
                city.rod((X,H,z+i*4),(X,H+9,z+i*4),.097,BLACK,5)
        for z in [-9,3.5]:
            X=sign*7.13
            city.pipe([(X,0,z),(X,5.75,z),(X-sign*.49,6.24,z),(X-sign*2.32,6.25,z)],.075,BLACK)
            city.box((sign*5.34,6.2,z),(1.23,.3,.44),BLACK)
            city.box((sign*5.34,6.02,z),(1.19,.086,.41),LAMP)
            city.box((X,1.77,z),(.187,1.74,.19),STONE)
            city.box((X,1,z),(.34,2,.34),BLACK)
        for i in range(4):
            X=sign*(7.62+.34*i)
            city.pipe([(X,8.6,-12.5),(X,7.5+i*.2,0),(X,8.6,12.5)],.025,BLACK,4)
        city.box((sign*4.48,.0061,0),(.118,.01,25),ENAMEL)
        for z in [-10,-5,0,5,10]:
            city.box((sign*2.25,.006,z),(.12,.009,2.63),ENAMEL)
    if m==1:
        for j in range(-9,10):
            city.box((j*.679,.009,0),(.39,.01,3.2),STONE)
        for z in [-5,-4]:
            city.box((0,8,z),(22,.57,.44),BLACK)
            city.box((0,10,z),(22,.36,.29),MORTAR)
            for j in range(14):
                city.box((j*1.5-9.75,9,z),(.15,2.51,.23),BLACK,.711*(-1)**j)
    city.bake()

for name,word in [('noise','KRAK!'),('cover','JACKRABBIT')]:
    for i,c in enumerate(word):
        curve=bpy.data.curves.new('type','FONT')
        curve.body=c
        curve.align_x='CENTER'
        curve.align_y='CENTER'
        curve.size=1
        curve.shear=.24
        curve.extrude=.12
        curve.bevel_depth=.027
        curve.bevel_resolution=2
        curve.resolution_u=12
        obj=bpy.data.objects.new(name+str(i),curve)
        bpy.context.collection.objects.link(obj)
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True)
        bpy.context.view_layer.objects.active=obj
        bpy.ops.object.convert(target='MESH')
        obj.rotation_euler[0]=pi/2
        obj['fx_part']=name+str(i)
        attr=obj.data.color_attributes.new(name='ink',type='FLOAT_COLOR',domain='POINT')
        for data in attr.data:data.color=(LETTER/16,.6,.5,1)
